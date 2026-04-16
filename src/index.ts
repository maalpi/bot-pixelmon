import { 
  Client, GatewayIntentBits, Collection, MessageFlags, EmbedBuilder, 
  ActionRowBuilder, ButtonBuilder, ButtonStyle, TextChannel,
  StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ModalBuilder,
  TextInputBuilder, TextInputStyle 
} from 'discord.js';
import { prisma } from './database';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

class MyClient extends Client {
  public commands: Collection<string, any>;
  constructor(options: any) {
    super(options);
    this.commands = new Collection();
  }
}

const client = new MyClient({
  intents: [GatewayIntentBits.Guilds],
});

// 1. CARREGAMENTO DOS COMANDOS
const commandsPath = path.join(__dirname, 'commands');
if (fs.existsSync(commandsPath)) {
  const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.ts'));
  for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    if ('data' in command && 'execute' in command) {
      client.commands.set(command.data.name, command);
    }
  }
}

client.on('interactionCreate', async interaction => {
  
  // --- A. COMANDOS DE BARRA ---
  if (interaction.isChatInputCommand()) {
    const command = (interaction.client as MyClient).commands.get(interaction.commandName);
    if (!command) return;
    try { await command.execute(interaction); } catch (error) { console.error(error); }
  } 

  // --- B. CLIQUE EM BOTÕES ---
  else if (interaction.isButton()) {
    const customId = interaction.customId;

    // 🟢 PASSO 1: BOTÃO DO PAINEL FIXO -> Abre a janela de BUSCA
    if (customId === 'abrir_modal_pedido') {
      const modal = new ModalBuilder()
        .setCustomId('modal_busca_pokemon')
        .setTitle('🔍 Buscar Pokémon');

      const buscaInput = new TextInputBuilder()
        .setCustomId('input_busca')
        .setLabel('Digite o nome ou iniciais (Ex: char)')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(buscaInput));

      await interaction.showModal(modal);
      return; 
    }

    // 🟡 PASSO 4: BOTÕES DE ESCOLHA DE HA -> Abre janela de Natureza/Obs
    else if (customId.startsWith('escolha_ha_')) {
      const parts = customId.split('_'); 
      const isHaStr = parts[2]; 
      const pokemonName = customId.replace(`escolha_ha_${isHaStr}_`, '');

      const modal = new ModalBuilder()
        .setCustomId(`modal_pedido_final_${isHaStr}_${pokemonName}`)
        .setTitle(`Detalhes finais: ${pokemonName.toUpperCase()}`);

      const natureInput = new TextInputBuilder()
        .setCustomId('input_nature')
        .setLabel('Qual a Natureza?')
        .setPlaceholder('Ex: Adamant, Jolly...')
        .setStyle(TextInputStyle.Short)
        .setRequired(true);

      const obsInput = new TextInputBuilder()
        .setCustomId('input_obs')
        .setLabel('Observações Adicionais')
        .setPlaceholder('Ex: Preciso para o torneio no sábado...')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(false);

      modal.addComponents(
        new ActionRowBuilder<TextInputBuilder>().addComponents(natureInput),
        new ActionRowBuilder<TextInputBuilder>().addComponents(obsInput)
      );

      await interaction.showModal(modal);
    }

    // 🔵 BOTÕES DE REIVINDICAR/CONCLUIR DO BREEDER
    else if (customId.startsWith('reivindicar_') || customId.startsWith('concluir_')) {
      const [acao, idString] = customId.split('_');
      const pedidoId = parseInt(idString);
      if (isNaN(pedidoId)) return;

      if (acao === 'reivindicar') {
          const pedido = await prisma.request.findUnique({ where: { id: pedidoId } });
          if (!pedido || pedido.status !== 'PENDENTE') {
            return interaction.reply({ content: '⚠️ Este pedido já foi pego ou não existe!', flags: MessageFlags.Ephemeral });
          }

          // 🔥 AQUI ENTRA A MUDANÇA: ABRE O MODAL DE PRAZO
          const modal = new ModalBuilder()
            .setCustomId(`modal_prazo_${pedidoId}`)
            .setTitle('Definir Prazo de Entrega');

          const prazoInput = new TextInputBuilder()
            .setCustomId('input_prazo')
            .setLabel('Em quantos dias/horas será entregue?')
            .setPlaceholder('Ex: 2 dias, 24 horas...')
            .setStyle(TextInputStyle.Short)
            .setRequired(true);

          modal.addComponents(new ActionRowBuilder<TextInputBuilder>().addComponents(prazoInput));

          await interaction.showModal(modal);
      }

      else if (acao === 'concluir') {
          const pedido = await prisma.request.findUnique({ where: { id: pedidoId } });
          if (pedido?.breederId !== interaction.user.id) return interaction.reply({ content: '⛔ Apenas o breeder responsável pode concluir.', flags: MessageFlags.Ephemeral });

          await prisma.request.update({ where: { id: pedidoId }, data: { status: 'CONCLUIDO', completedAt: new Date() } });
          const embedFinalizado = EmbedBuilder.from(interaction.message.embeds[0]!).setColor('#00FF00').setTitle('✅ Pedido Concluído');
          await interaction.message.edit({ embeds: [embedFinalizado], components: [] });
          
          const entregaChannel = await interaction.client.channels.fetch(process.env.ENTREGA_CHANNEL_ID!) as TextChannel;
          if (entregaChannel) {
            await entregaChannel.send({ content: `📦 Pokémon de <@${pedido?.requesterId}> pronto!`, embeds: [new EmbedBuilder().setColor('#00FF00').setDescription(`O breeder <@${interaction.user.id}> concluiu um **${pedido?.pokemon.toUpperCase()}**.`)] });
          }
          await interaction.reply({ content: '🎉 Pedido finalizado!', flags: MessageFlags.Ephemeral });
      }
    }
  }

  // --- C. ENVIO DOS FORMULÁRIOS (MODAIS) ---
  else if (interaction.isModalSubmit()) {
    
    // 🔥 AQUI ESTÁ O NOVO BLOCO DO MODAL DE PRAZO!
    if (interaction.customId.startsWith('modal_prazo_')) {
      // 1. Evita o erro "Algo deu errado" do Discord
      await interaction.deferUpdate();

      try {
        const pedidoId = parseInt(interaction.customId.replace('modal_prazo_', ''));
        const prazoInformado = interaction.fields.getTextInputValue('input_prazo');

        // 2. Atualiza o banco de dados
        const pedido = await prisma.request.update({
          where: { id: pedidoId },
          data: { status: 'ANDAMENTO', breederId: interaction.user.id }
        });

        // 3. Atualiza a mensagem no canal dos breeders
        const embedAtualizado = EmbedBuilder.from(interaction.message!.embeds[0]!)
          .setColor('#FFA500')
          .setTitle('⏳ Pedido em Andamento')
          .addFields(
            { name: 'Breeder', value: `<@${interaction.user.id}>`, inline: true },
            { name: 'Prazo', value: `**${prazoInformado}**`, inline: true }
          );

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder().setCustomId(`concluir_${pedidoId}`).setLabel('Concluir').setStyle(ButtonStyle.Success)
        );

        await interaction.editReply({ embeds: [embedAtualizado], components: [row] });

        // 4. Tenta notificar o cliente via DM
        try {
          const cliente = await interaction.client.users.fetch(pedido.requesterId);
          if (cliente) {
            const embedCliente = new EmbedBuilder()
              .setTitle('🥚 Seu pedido foi aceito!')
              .setDescription(`Olá! O breeder <@${interaction.user.id}> assumiu seu pedido de **${pedido.pokemon.toUpperCase()}**.`)
              .addFields({ name: '📅 Prazo de entrega', value: `Até **${prazoInformado}**` })
              .setColor('#5865F2')
              .setTimestamp();

            await cliente.send({ embeds: [embedCliente] });
          }
        } catch (error) {
          console.log(`Aviso: O usuário fechou as DMs e não pôde receber a notificação de prazo.`);
        }

        // 5. Manda a resposta verde confirmando para o breeder
        await interaction.followUp({ content: `✅ Pedido assumido! O membro foi notificado do prazo de **${prazoInformado}**.`, flags: MessageFlags.Ephemeral });

      } catch (error) {
        console.error('Erro ao salvar o prazo do pedido:', error);
        await interaction.followUp({ content: '❌ Houve um erro interno ao salvar o prazo no banco de dados.', flags: MessageFlags.Ephemeral });
      }
    }

    // 🟢 PASSO 2: Resultado da BUSCA do Pokémon (Gera o Dropdown)
    else if (interaction.customId === 'modal_busca_pokemon') {
      const termo = interaction.fields.getTextInputValue('input_busca').toLowerCase().trim();

      const resultados = await prisma.pokemonCatalog.findMany({
        where: { name: { contains: termo }, isAvailable: true },
        take: 25 
      });

      if (resultados.length === 0) {
        return interaction.reply({ 
          content: `❌ Não encontramos nenhum Pokémon com "**${termo}**" no catálogo. Tente de novo!`, 
          flags: MessageFlags.Ephemeral 
        });
      }

      const select = new StringSelectMenuBuilder()
        .setCustomId('selecionar_pokemon')
        .setPlaceholder('Selecione o Pokémon exato...')
        .addOptions(
          resultados.map(p => 
            new StringSelectMenuOptionBuilder()
              .setLabel(p.name.toUpperCase())
              .setValue(p.name)
              .setDescription(p.hasHa ? 'Possui HA' : 'Apenas Normal')
          )
        );

      const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(select);

      await interaction.reply({ 
        content: `🔎 Encontramos **${resultados.length}** resultado(s) para "${termo}". Escolha o seu:`, 
        components: [row], 
        flags: MessageFlags.Ephemeral 
      });
    }

    // 🟢 PASSO 5: Envio final do pedido para o banco e canal de breeders
    else if (interaction.customId.startsWith('modal_pedido_final_')) {
      const idRest = interaction.customId.replace('modal_pedido_final_', ''); 
      const isHaStr = idRest.substring(0, 3); 
      const pokemonName = idRest.substring(4); 
      
      const isHaRequest = isHaStr === 'sim';
      const nature = interaction.fields.getTextInputValue('input_nature');
      const obs = interaction.fields.getTextInputValue('input_obs') || 'Nenhuma';

      await prisma.user.upsert({
        where: { id: interaction.user.id },
        update: {},
        create: { id: interaction.user.id, role: 'SOLOQ' }
      });

      const pedido = await prisma.request.create({
        data: { pokemon: pokemonName, isHa: isHaRequest, requesterId: interaction.user.id }
      });

      await interaction.update({ 
        content: `✅ Seu pedido de **${pokemonName.toUpperCase()}** foi enviado aos breeders com sucesso!`,
        components: [] 
      });

      const breederChannelId = process.env.BREEDER_CHANNEL_ID;
      if (breederChannelId) {
        const breederChannel = await interaction.client.channels.fetch(breederChannelId) as TextChannel;
        if (breederChannel) {
          const embed = new EmbedBuilder()
            .setTitle('🥚 Novo Pedido de Breed!')
            .setColor('#0099ff')
            .addFields(
              { name: 'Pokémon', value: pokemonName.toUpperCase(), inline: true },
              { name: 'HA', value: isHaRequest ? '✅ Sim' : '❌ Não', inline: true },
              { name: 'Natureza', value: nature, inline: true },
              { name: 'Observações', value: obs, inline: false },
              { name: 'Membro', value: `<@${interaction.user.id}>`, inline: false }
            )
            .setFooter({ text: `ID do Pedido: ${pedido.id}` })
            .setTimestamp();

          const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
            new ButtonBuilder().setCustomId(`reivindicar_${pedido.id}`).setLabel('Reivindicar Pedido').setStyle(ButtonStyle.Primary)
          );

          await breederChannel.send({ embeds: [embed], components: [row] });
        }
      }
    }
  }

  // --- D. 🟢 PASSO 3: SELEÇÃO NO MENU DE POKÉMON -> Mostra botões de HA ---
  else if (interaction.isStringSelectMenu()) {
    if (interaction.customId === 'selecionar_pokemon') {
      const pokemonSelecionado = interaction.values[0];
      if (!pokemonSelecionado) return;

      const pokemonInfo = await prisma.pokemonCatalog.findUnique({ where: { name: pokemonSelecionado } });

      const row = new ActionRowBuilder<ButtonBuilder>();

      if (pokemonInfo?.hasHa) {
        row.addComponents(
          new ButtonBuilder().setCustomId(`escolha_ha_sim_${pokemonSelecionado}`).setLabel('Sim, com HA').setStyle(ButtonStyle.Success),
          new ButtonBuilder().setCustomId(`escolha_ha_nao_${pokemonSelecionado}`).setLabel('Não, versão Normal').setStyle(ButtonStyle.Secondary)
        );
      } else {
        row.addComponents(
          new ButtonBuilder().setCustomId(`escolha_ha_nao_${pokemonSelecionado}`).setLabel('Continuar (Sem HA - Indisponível no banco)').setStyle(ButtonStyle.Primary)
        );
      }

      await interaction.update({ 
        content: `Você selecionou **${pokemonSelecionado.toUpperCase()}**. Escolha sobre a Hidden Ability:`, 
        components: [row] 
      });
    }
  }
});

client.once('clientReady', (c) => { console.log(`✅ Bot online como ${c.user.tag}`); });
client.login(process.env.DISCORD_TOKEN);
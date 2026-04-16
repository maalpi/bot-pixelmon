import { 
  SlashCommandBuilder, ChatInputCommandInteraction, AutocompleteInteraction, 
  EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, TextChannel, MessageFlags 
} from 'discord.js';
import { prisma } from '../database';

export const data = new SlashCommandBuilder()
  .setName('pedido')
  .setDescription('Faça um pedido de Pokémon na fila SoloQ')
  .addStringOption(option => 
    option.setName('pokemon')
      .setDescription('Comece a digitar o nome do Pokémon...')
      .setAutocomplete(true) // 🌟 Mágica do Autocomplete ativada!
      .setRequired(true)
  )
  .addBooleanOption(option => 
    option.setName('ha')
      .setDescription('Com Hidden Ability (HA)?')
      .setRequired(true)
  )
  .addStringOption(option => 
    option.setName('natureza')
      .setDescription('Qual a Natureza? (Ex: Adamant, Jolly)')
      .setRequired(true)
  )
  .addStringOption(option => 
    option.setName('observacoes')
      .setDescription('Observações extras para o breeder')
      .setRequired(false)
  );

// =========================================================
// LÓGICA DO AUTOCOMPLETE (Enquanto ele digita)
// =========================================================
export async function autocomplete(interaction: AutocompleteInteraction) {
  const focusedValue = interaction.options.getFocused().toLowerCase();
  
  // Busca no banco até 25 Pokémons que tenham o texto digitado
  const choices = await prisma.pokemonCatalog.findMany({
    where: { name: { contains: focusedValue }, isAvailable: true },
    take: 25 
  });

  await interaction.respond(
    choices.map(p => ({ name: p.name.toUpperCase(), value: p.name }))
  );
}

// =========================================================
// LÓGICA DE EXECUÇÃO (Quando ele dá Enter)
// =========================================================
export async function execute(interaction: ChatInputCommandInteraction) {
  const pokemonName = interaction.options.getString('pokemon', true).toLowerCase();
  const isHaRequest = interaction.options.getBoolean('ha', true);
  const nature = interaction.options.getString('natureza', true);
  const obs = interaction.options.getString('observacoes') || 'Nenhuma';
  const userId = interaction.user.id;

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    // 1. Verifica se o Pokémon está no catálogo
    const pokemonCatalogado = await prisma.pokemonCatalog.findUnique({
      where: { name: pokemonName }
    });

    if (!pokemonCatalogado) {
      return interaction.editReply(`❌ O Pokémon **${pokemonName}** não está no nosso catálogo. Verifique o nome.`);
    }

    if (!pokemonCatalogado.isAvailable) {
      return interaction.editReply(`🚫 O Pokémon **${pokemonName}** não está disponível para pedidos no momento.`);
    }

    if (isHaRequest && !pokemonCatalogado.hasHa) {
      return interaction.editReply(`⚠️ Nós não temos o **${pokemonName.toUpperCase()}** com Hidden Ability (HA) disponível no estoque. Faça o pedido marcando "Falso" no HA.`);
    }

    // 2. Salva o usuário e o pedido no banco
    await prisma.user.upsert({
      where: { id: userId },
      update: {},
      create: { id: userId, role: 'SOLOQ' }
    });

    const pedido = await prisma.request.create({
      data: {
        pokemon: pokemonName,
        isHa: isHaRequest,
        requesterId: userId
      }
    });

    // Responde ao usuário que pediu
    await interaction.editReply(`✅ Pedido de **${pokemonName.toUpperCase()}** ${isHaRequest ? '(HA)' : ''} registrado com sucesso!`);

    // 3. NOTIFICAR O CANAL DOS BREEDERS
    const breederChannelId = process.env.BREEDER_CHANNEL_ID;
    
    if (breederChannelId) {
      const breederChannel = await interaction.client.channels.fetch(breederChannelId) as TextChannel;

      if (breederChannel) {
        const embed = new EmbedBuilder()
          .setTitle('🥚 Novo Pedido de Breed!')
          .setColor('#0099ff')
          .addFields(
            { name: 'Pokémon', value: `**${pokemonName.toUpperCase()}**`, inline: true },
            { name: 'Hidden Ability (HA)', value: isHaRequest ? '✅ Sim' : '❌ Não', inline: true },
            { name: 'Natureza', value: nature, inline: true },
            { name: 'Observações', value: obs, inline: false },
            { name: 'Cliente', value: `<@${userId}>`, inline: false }
          )
          .setFooter({ text: `ID do Pedido: ${pedido.id}` })
          .setTimestamp();

        const reivindicarBtn = new ButtonBuilder()
          .setCustomId(`reivindicar_${pedido.id}`)
          .setLabel('Reivindicar Pedido')
          .setStyle(ButtonStyle.Primary);

        const row = new ActionRowBuilder<ButtonBuilder>().addComponents(reivindicarBtn);

        await breederChannel.send({ embeds: [embed], components: [row] });
      }
    }

  } catch (error) {
    console.error(error);
    await interaction.editReply('❌ Houve um erro ao processar seu pedido.');
  }
}
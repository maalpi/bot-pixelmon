import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, MessageFlags, TextChannel, AttachmentBuilder } from 'discord.js';
import * as path from 'path';

export const data = new SlashCommandBuilder()
  .setName('setup-painel')
  .setDescription('[ADMIN] Cria o painel fixo de pedidos neste canal')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction: ChatInputCommandInteraction) {
  
  // 2. Construção do Embed com o seu texto
  const embed = new EmbedBuilder()
    .setColor('#ddc7a1') 
    .setDescription(
      `# 🧬 Bem-vindo(a) ao SISTEMA DE BREED!\n` +
      `O sistema oficial da guilda para solicitação de Pokémon com qualidade garantida, contando com breeders especializados para atender cada pedido com precisão e cuidado.\n` +
      `# 📦 • Solicitações\n` +
      `• Você pode solicitar qualquer Pokémon disponível em [**nossa lista**](https://www.notion.so/HA-s-Pixelmon-330-410-11-21-1-24-1772927fd9538088a18bfe435bc05d43?source=copy_link), com ou sem Hidden Ability.\n` +
      `# 📝 • Como solicitar\n` +
      `• Escolha o Pokémon desejado.\n` +
      `• Defina a natureza e se será com HA ou sem HA.\n` +
      `• Inclua observações, se necessário, para o breeder.\n` +
      `# ⏱️ • Cooldowns\n` +
      `• 7 dias → Com ou sem HA\n` +
      `• 10 dias → Pokémon que só breedam com Ditto\n` +
      `# 📌 • Informações\n` +
      `• Um breeder disponível assumirá a solicitação e iniciará o processo.\n` +
      `• Você será notificado assim que o breed estiver concluído.\n` +
      `> • **Pedidos com HA serão sempre entregues castrados, sem exceções.**\n` +
      `> • **Level, EVs e moves são de responsabilidade do membro após a entrega.**`
    )
    // Isso coloca a imagem DENTRO do card, no final do texto

  // 3. Botão
  const btn = new ButtonBuilder()
    .setCustomId('abrir_modal_pedido')
    .setLabel('Fazer Pedido')
    .setEmoji('🛒') 
    .setStyle(ButtonStyle.Primary);

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(btn);

  const channel = interaction.channel as TextChannel;
  
  await channel.send({ 
    embeds: [embed], 
    components: [row], 
  });
  
  await interaction.reply({ content: '✅ Painel configurado com sucesso!', flags: MessageFlags.Ephemeral });
}
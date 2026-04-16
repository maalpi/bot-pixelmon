import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, MessageFlags } from 'discord.js';
import { prisma } from '../database';

export const data = new SlashCommandBuilder()
  .setName('meus-pedidos')
  .setDescription('Veja seus breeds em andamento e seu histórico');

export async function execute(interaction: ChatInputCommandInteraction) {
  const userId = interaction.user.id;

  try {
    const ativos = await prisma.request.findMany({
      where: { breederId: userId, status: 'ANDAMENTO' }
    });

    const concluidos = await prisma.request.count({
      where: { breederId: userId, status: 'CONCLUIDO' }
    });

    const embed = new EmbedBuilder()
      .setTitle('📋 Meu Painel de Breeder')
      .setColor('#5865F2')
      .addFields(
        { name: '✅ Total Concluído', value: `${concluidos} pokémons`, inline: true },
        { name: '⏳ Em Aberto', value: `${ativos.length} pokémons`, inline: true }
      );

    if (ativos.length > 0) {
      const lista = ativos.map(p => `• **${p.pokemon.toUpperCase()}** (ID: ${p.id})`).join('\n');
      embed.addFields({ name: 'Pedidos para entregar:', value: lista });
    } else {
      embed.addFields({ name: 'Pedidos para entregar:', value: 'Você não tem pedidos pendentes no momento.' });
    }

    await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
  } catch (error) {
    console.error(error);
    await interaction.reply({ content: 'Erro ao buscar seus dados.', flags: MessageFlags.Ephemeral });
  }
}
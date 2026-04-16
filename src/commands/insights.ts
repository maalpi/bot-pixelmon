import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder, GuildMemberRoleManager, MessageFlags } from 'discord.js';
import { prisma } from '../database';

export const data = new SlashCommandBuilder()
  .setName('insights')
  .setDescription('[LÍDER] Veja estatísticas e rankings do servidor')
  // Subcomando 1: Breeders
  .addSubcommand(subcommand =>
    subcommand
      .setName('breeder')
      .setDescription('Ranking de funcionários que mais concluíram pedidos')
      .addIntegerOption(option => 
        option.setName('dias')
          .setDescription('Filtrar pelos últimos X dias (ex: 7, 30)')
          .setRequired(true)
      )
  )
  // Subcomando 2: Pedidos (Jogadores)
  .addSubcommand(subcommand =>
    subcommand
      .setName('pedidos')
      .setDescription('Ranking de SoloQs que mais fizeram pedidos')
      .addIntegerOption(option => 
        option.setName('dias')
          .setDescription('Filtrar pelos últimos X dias (ex: 7, 30)')
          .setRequired(true)
      )
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  // 1. SEGURANÇA: VERIFICAÇÃO DE CARGO
  const roles = interaction.member?.roles as GuildMemberRoleManager;
  const hasLiderRole = roles.cache.some(role => 
    role.name.toLowerCase() === 'lider' || role.name.toLowerCase() === 'líder'
  );

  if (!hasLiderRole) {
    return interaction.reply({ 
      content: '⛔ **Acesso Negado:** Apenas membros com o cargo de **Líder** podem visualizar os insights.', 
      flags: MessageFlags.Ephemeral
    });
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral }); 

  try {
    // 2. CAPTURA DOS PARÂMETROS
    const subcomando = interaction.options.getSubcommand();
    const dias = interaction.options.getInteger('dias', true);

    // Calcula a data de corte baseada no número de dias
    const dataLimite = new Date();
    dataLimite.setDate(dataLimite.getDate() - dias);

    const embed = new EmbedBuilder()
      .setColor('#FFD700') // Dourado
      .setFooter({ text: 'Sistema de Agendamento Pixelmon' })
      .setTimestamp();

    let rankingText = '';

    // ==========================================
    // LÓGICA DO SUBCOMANDO: BREEDER
    // ==========================================
    if (subcomando === 'breeder') {
      const concluidosNoPeriodo = await prisma.request.count({ 
        where: { status: 'CONCLUIDO', completedAt: { gte: dataLimite } } 
      });

      const ranking = await prisma.user.findMany({
        select: {
          id: true,
          _count: {
            select: {
              pedidosBreedados: { where: { status: 'CONCLUIDO', completedAt: { gte: dataLimite } } }
            }
          }
        },
        orderBy: {
          pedidosBreedados: { _count: 'desc' }
        },
        take: 5
      });

      // Filtra apenas quem tem mais de 0 no período e monta o texto
      const breedersAtivos = ranking.filter(user => user._count.pedidosBreedados > 0);

      if (breedersAtivos.length === 0) {
        rankingText = `Nenhum breeder concluiu pedidos nos últimos ${dias} dias.`;
      } else {
        breedersAtivos.forEach((user, index) => {
          rankingText += `**${index + 1}º** <@${user.id}> - ${user._count.pedidosBreedados} concluídos\n`;
        });
      }

      embed.setTitle(`🏆 Insights de Breeders (Últimos ${dias} dias)`);
      embed.addFields(
        { name: '📊 Total de Entregas no Período', value: `**${concluidosNoPeriodo}** Pokémons`, inline: false },
        { name: '🏅 Top 5 Breeders', value: rankingText, inline: false }
      );
    }

    // ==========================================
    // LÓGICA DO SUBCOMANDO: PEDIDOS
    // ==========================================
    else if (subcomando === 'pedidos') {
      const pedidosNoPeriodo = await prisma.request.count({ 
        where: { createdAt: { gte: dataLimite } } 
      });

      const ranking = await prisma.user.findMany({
        select: {
          id: true,
          _count: {
            select: {
              pedidosFeitos: { where: { createdAt: { gte: dataLimite } } }
            }
          }
        },
        orderBy: {
          pedidosFeitos: { _count: 'desc' }
        },
        take: 5
      });

      const jogadoresAtivos = ranking.filter(user => user._count.pedidosFeitos > 0);

      if (jogadoresAtivos.length === 0) {
        rankingText = `Nenhum pedido foi feito nos últimos ${dias} dias.`;
      } else {
        jogadoresAtivos.forEach((user, index) => {
          rankingText += `**${index + 1}º** <@${user.id}> - ${user._count.pedidosFeitos} pedidos\n`;
        });
      }

      embed.setTitle(`📦 Insights de Pedidos (Últimos ${dias} dias)`);
      embed.addFields(
        { name: '📈 Total de Pedidos no Período', value: `**${pedidosNoPeriodo}** solicitações`, inline: false },
        { name: '🔥 Top 5 Clientes (SoloQ)', value: rankingText, inline: false }
      );
    }

    // 4. ENVIA O RELATÓRIO
    await interaction.editReply({ embeds: [embed] });

  } catch (error) {
    console.error(error);
    await interaction.editReply('❌ Houve um erro ao gerar os insights.');
  }
}
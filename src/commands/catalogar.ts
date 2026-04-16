import { SlashCommandBuilder, ChatInputCommandInteraction, PermissionFlagsBits } from 'discord.js';
import { prisma } from '../database';

export const data = new SlashCommandBuilder()
  .setName('catalogar')
  .setDescription('[ADMIN] Adiciona ou atualiza um Pokémon no catálogo do servidor')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator) // Só admins podem usar
  .addStringOption(option => 
    option.setName('pokemon')
      .setDescription('Nome do Pokémon')
      .setRequired(true)
  )
  .addBooleanOption(option => 
    option.setName('ha')
      .setDescription('Temos a Hidden Ability (HA)?')
      .setRequired(true)
  )
  .addBooleanOption(option => 
    option.setName('disponivel')
      .setDescription('Estamos aceitando pedidos dele?')
      .setRequired(true)
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  // Pega o nome e já converte para minúsculo para padronizar o banco
  const pokemonName = interaction.options.getString('pokemon', true).toLowerCase();
  const hasHa = interaction.options.getBoolean('ha', true);
  const isAvailable = interaction.options.getBoolean('disponivel', true);

  await interaction.deferReply({ ephemeral: true });

  try {
    // Upsert: Se não existir ele cria, se existir ele atualiza os dados
    await prisma.pokemonCatalog.upsert({
      where: { name: pokemonName },
      update: { hasHa, isAvailable },
      create: { name: pokemonName, hasHa, isAvailable }
    });

    await interaction.editReply(`✅ O Pokémon **${pokemonName}** foi salvo no catálogo!\nHA: ${hasHa ? 'Sim' : 'Não'} | Disponível: ${isAvailable ? 'Sim' : 'Não'}`);
  } catch (error) {
    console.error(error);
    await interaction.editReply('❌ Houve um erro ao salvar no catálogo.');
  }
}
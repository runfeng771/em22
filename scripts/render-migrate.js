#!/usr/bin/env node

/**
 * Render-specific migration script
 * Handles database migrations in Render environment
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting Render database migration...');

const isRender = process.env.RENDER === 'true';

if (!isRender) {
  console.log('⚠️  This script is designed for Render environment');
  console.log('💡 Use setup-database.js for local development');
  process.exit(0);
}

async function renderMigration() {
  try {
    // Check if we have a database URL
    const databaseUrl = process.env.DATABASE_URL || process.env.RENDER_DATABASE_URL;
    
    if (!databaseUrl) {
      throw new Error('DATABASE_URL or RENDER_DATABASE_URL environment variable is required');
    }

    console.log(`📊 Database URL: ${databaseUrl.replace(/\/\/([^:]+):([^@]+)@/, '//***:***@')}`);

    // Generate Prisma client
    console.log('📦 Generating Prisma client...');
    execSync('npx prisma generate', { stdio: 'inherit' });

    // Check if this is PostgreSQL
    const isPostgreSQL = databaseUrl.startsWith('postgresql://');
    
    if (isPostgreSQL) {
      console.log('🐘 PostgreSQL detected, using migrations...');
      
      // Try to create a migration first
      try {
        console.log('📝 Creating migration...');
        execSync('npx prisma migrate dev --name init', { stdio: 'inherit' });
      } catch (error) {
        console.log('⚠️  Migration creation failed, trying to apply existing migrations...');
        try {
          execSync('npx prisma migrate deploy', { stdio: 'inherit' });
        } catch (deployError) {
          console.log('⚠️  Migration deploy failed, using db push...');
          execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit' });
        }
      }
    } else {
      console.log('📄 SQLite detected, using db push...');
      execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit' });
    }

    // Verify database connection
    console.log('🔍 Verifying database connection...');
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    
    try {
      await prisma.$queryRaw`SELECT 1`;
      
      // Check if tables exist
      const tables = await prisma.$queryRaw`
        SELECT name FROM sqlite_master 
        WHERE type='table' AND name IN ('User', 'Post')
      `;
      
      console.log(`✅ Database connection successful! Tables found: ${tables.length}`);
      
      // Seed some initial data if tables are empty
      const userCount = await prisma.user.count();
      if (userCount === 0) {
        console.log('🌱 Seeding initial data...');
        await prisma.user.create({
          data: {
            email: 'admin@example.com',
            name: 'Admin User',
          },
        });
        console.log('✅ Initial data seeded');
      }
      
    } catch (error) {
      console.error('❌ Database verification failed:', error.message);
      throw error;
    } finally {
      await prisma.$disconnect();
    }

    console.log('🎉 Render database migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Render database migration failed:', error.message);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Migration interrupted');
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Migration terminated');
  process.exit(1);
});

// Run the migration
renderMigration();
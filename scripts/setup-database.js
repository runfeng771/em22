#!/usr/bin/env node

/**
 * Database Setup Script for Render Deployment
 * This script handles database initialization and migrations
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

console.log('🚀 Starting database setup...');

// Check if we're in Render environment
const isRender = process.env.RENDER === 'true';
const isProduction = process.env.NODE_ENV === 'production';

console.log(`Environment: ${isRender ? 'Render' : isProduction ? 'Production' : 'Development'}`);

async function setupDatabase() {
  try {
    // Generate Prisma client
    console.log('📦 Generating Prisma client...');
    execSync('npx prisma generate', { stdio: 'inherit' });

    // Check if database exists and run migrations
    console.log('🔄 Running database migrations...');
    
    if (isRender || isProduction) {
      // For production/Render, use push for simplicity (can be changed to migrate)
      console.log('📝 Using db push for production environment...');
      execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit' });
    } else {
      // For development, use migrate
      console.log('📝 Using db migrate for development...');
      try {
        execSync('npx prisma migrate dev', { stdio: 'inherit' });
      } catch (error) {
        console.log('⚠️  Migration failed, trying db push...');
        execSync('npx prisma db push', { stdio: 'inherit' });
      }
    }

    // Create database directory if it doesn't exist (for SQLite)
    const dbPath = process.env.DATABASE_URL?.replace('file:', '') || './dev.db';
    const dbDir = path.dirname(dbPath);
    
    if (!fs.existsSync(dbDir)) {
      console.log(`📁 Creating database directory: ${dbDir}`);
      fs.mkdirSync(dbDir, { recursive: true });
    }

    // Verify database connection
    console.log('🔍 Verifying database connection...');
    const { PrismaClient } = require('@prisma/client');
    const prisma = new PrismaClient();
    
    try {
      await prisma.$queryRaw`SELECT 1`;
      console.log('✅ Database connection successful!');
    } catch (error) {
      console.error('❌ Database connection failed:', error.message);
      throw error;
    } finally {
      await prisma.$disconnect();
    }

    console.log('🎉 Database setup completed successfully!');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error.message);
    process.exit(1);
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Database setup interrupted');
  process.exit(1);
});

process.on('SIGTERM', () => {
  console.log('\n🛑 Database setup terminated');
  process.exit(1);
});

// Run the setup
setupDatabase();
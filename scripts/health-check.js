#!/usr/bin/env node

/**
 * Database Health Check Script for Render
 * This script checks database connectivity and returns appropriate exit codes
 */

const { PrismaClient } = require('@prisma/client');

console.log('🔍 Starting database health check...');

async function healthCheck() {
  const prisma = new PrismaClient({
    log: ['error'],
  });

  try {
    // Test basic database connection
    await prisma.$queryRaw`SELECT 1`;
    
    // Test if we can query the User table
    const userCount = await prisma.user.count();
    console.log(`✅ Database healthy. Users in database: ${userCount}`);
    
    // Test if we can query the Post table
    const postCount = await prisma.post.count();
    console.log(`✅ Posts in database: ${postCount}`);
    
    console.log('🎉 Database health check passed!');
    process.exit(0);
    
  } catch (error) {
    console.error('❌ Database health check failed:', error.message);
    
    // Provide more detailed error information
    if (error.message.includes('Connection refused')) {
      console.error('🔧 Possible causes:');
      console.error('   - Database server is not running');
      console.error('   - Database connection string is incorrect');
      console.error('   - Network connectivity issues');
    } else if (error.message.includes('Authentication failed')) {
      console.error('🔧 Possible causes:');
      console.error('   - Invalid database credentials');
      console.error('   - User does not have permission to access database');
    } else if (error.message.includes('does not exist')) {
      console.error('🔧 Possible causes:');
      console.error('   - Database has not been created');
      console.error('   - Tables have not been migrated');
      console.error('   - Run setup-database.js script first');
    }
    
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

// Handle timeout
const timeout = setTimeout(() => {
  console.error('❌ Database health check timed out after 30 seconds');
  process.exit(1);
}, 30000);

// Run health check
healthCheck().finally(() => {
  clearTimeout(timeout);
});
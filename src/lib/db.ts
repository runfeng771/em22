import { PrismaClient } from '@prisma/client'

// Global prisma client to avoid multiple instances in development
const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

// Function to create a new Prisma client with appropriate configuration
const createPrismaClient = () => {
  const isProduction = process.env.NODE_ENV === 'production'
  const isRender = process.env.RENDER === 'true'
  
  // Base configuration
  const clientConfig = {
    log: isProduction ? ['error'] : ['query', 'info', 'warn', 'error'],
  }

  // Add SSL configuration for PostgreSQL in production
  if (isProduction || isRender) {
    Object.assign(clientConfig, {
      // For PostgreSQL connections in production
      datasources: {
        db: {
          url: process.env.DATABASE_URL || process.env.RENDER_DATABASE_URL,
        },
      },
    })
  }

  return new PrismaClient(clientConfig)
}

// Export the database client
export const db =
  globalForPrisma.prisma ??
  createPrismaClient()

// Store the client in global scope for development to avoid multiple instances
if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = db
}

// Health check function for database connectivity
export const checkDatabaseHealth = async () => {
  try {
    await db.$queryRaw`SELECT 1`
    return { status: 'healthy', message: 'Database connection successful' }
  } catch (error) {
    console.error('Database health check failed:', error)
    return { 
      status: 'unhealthy', 
      message: 'Database connection failed',
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

// Graceful shutdown function
export const disconnectDatabase = async () => {
  try {
    await db.$disconnect()
    console.log('Database disconnected successfully')
  } catch (error) {
    console.error('Error disconnecting from database:', error)
  }
}
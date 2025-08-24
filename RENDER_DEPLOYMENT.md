# Render Deployment Guide

This guide explains how to deploy your Next.js application with Prisma database to Render platform.

## Prerequisites

1. A Render account (https://render.com)
2. A GitHub repository with your code
3. Database credentials (either Render PostgreSQL or external database)

## Database Options

### Option 1: Render PostgreSQL (Recommended)

1. **Create PostgreSQL Database on Render:**
   - Go to Render Dashboard
   - Click "New +" → "PostgreSQL"
   - Choose a plan (Free tier available)
   - Note the database connection string

2. **Set Environment Variables:**
   ```bash
   DATABASE_URL=postgresql://username:password@hostname:port/database
   RENDER_DATABASE_URL=postgresql://username:password@hostname:port/database
   DATABASE_SSL=true
   ```

### Option 2: External Database

1. **Use your existing PostgreSQL database:**
   - Set the `DATABASE_URL` environment variable
   - Ensure SSL is enabled for security

### Option 3: SQLite (Not Recommended for Production)

SQLite can be used for testing but is **not recommended** for production on Render because:
- Render's filesystem is ephemeral
- Data can be lost during deployments
- Not suitable for scaling

## Deployment Methods

### Method 1: Using render.yaml (Recommended)

1. **Commit the render.yaml file** to your repository
2. **Connect your GitHub repository** to Render
3. **Render will automatically detect** the service configuration
4. **Set environment variables** in Render dashboard:
   - `DATABASE_URL` or `RENDER_DATABASE_URL`
   - `DATABASE_SSL=true`

### Method 2: Manual Setup

1. **Create Web Service:**
   - Go to Render Dashboard → "New +" → "Web Service"
   - Connect your GitHub repository
   - Configure:
     - **Runtime**: Node.js
     - **Build Command**: `npm run render:build`
     - **Start Command**: `npm run render:start`
     - **Instance Type**: Starter (or higher)

2. **Set Environment Variables:**
   ```bash
   NODE_ENV=production
   RENDER=true
   DATABASE_URL=your_database_url
   DATABASE_SSL=true
   ```

### Method 3: Using Docker

1. **Ensure Dockerfile is present** in your repository
2. **Create Web Service** with Docker runtime
3. **Set environment variables** as above

## Environment Variables

### Required Variables
- `DATABASE_URL` - Your database connection string
- `NODE_ENV=production` - Production mode
- `RENDER=true` - Render environment flag

### Optional Variables
- `RENDER_DATABASE_URL` - Alternative database URL
- `DATABASE_SSL=true` - Enable SSL for database connections
- `SHADOW_DATABASE_URL` - Shadow database for migrations

## Database Migration

The deployment process automatically handles database migrations:

1. **During Build:**
   - Generates Prisma client
   - Runs database migrations using `prisma db push`
   - Creates database schema if it doesn't exist

2. **Health Check:**
   - Verifies database connectivity
   - Checks if tables exist
   - Seeds initial data if needed

## Health Check

Render uses the `/api/health` endpoint to monitor your application. This endpoint:
- Checks database connectivity
- Returns appropriate HTTP status codes
- Provides detailed health information

## Local Development

To test the deployment setup locally:

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up database:**
   ```bash
   npm run db:setup
   ```

3. **Run development server:**
   ```bash
   npm run dev
   ```

4. **Check health:**
   ```bash
   npm run db:health
   ```

## Troubleshooting

### Common Issues

1. **Database Connection Failed:**
   - Check `DATABASE_URL` format
   - Verify database credentials
   - Ensure SSL is enabled

2. **Migration Failed:**
   - Check database permissions
   - Verify database exists
   - Run `npm run render:migrate` manually

3. **Build Failed:**
   - Check Node.js version compatibility
   - Verify all dependencies are installed
   - Check build logs for specific errors

### Debug Commands

Run these commands in Render shell to debug:

```bash
# Check database connection
npm run db:health

# Manually run migrations
npm run render:migrate

# Check environment variables
env | grep -E "(DATABASE|NODE_ENV|RENDER)"
```

## Scaling

### Horizontal Scaling

1. **Add more instances** in Render dashboard
2. **Use external database** (SQLite won't work with multiple instances)
3. **Configure connection pooling** if needed

### Database Scaling

1. **Upgrade PostgreSQL plan** for better performance
2. **Add read replicas** for high-traffic applications
3. **Implement caching** to reduce database load

## Security

1. **Always use SSL** for database connections
2. **Rotate database credentials** regularly
3. **Use environment variables** for sensitive data
4. **Enable Render's DDoS protection**
5. **Regularly update dependencies**

## Monitoring

1. **Render Metrics:**
   - CPU usage
   - Memory usage
   - Response times
   - Error rates

2. **Database Monitoring:**
   - Connection count
   - Query performance
   - Storage usage

3. **Application Monitoring:**
   - Health check endpoint
   - Application logs
   - Error tracking

## Backup Strategy

1. **Render PostgreSQL:**
   - Automatic daily backups
   - Point-in-time recovery
   - Manual backup options

2. **Custom Backup:**
   - Use `pg_dump` for PostgreSQL
   - Store backups in cloud storage
   - Test backup restoration regularly

## Support

If you encounter issues:

1. **Check Render documentation**: https://render.com/docs
2. **Review deployment logs**
3. **Test locally with production settings**
4. **Contact Render support** for platform-specific issues

For database-related issues, refer to Prisma documentation: https://www.prisma.io/docs
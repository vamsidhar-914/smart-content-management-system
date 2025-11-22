# Deployment Guide for Smart Content Management System

This guide provides instructions for deploying the Smart Content Management System to production environments.

## Production Deployment Options

### 1. Vercel (Recommended for Next.js)

#### Prerequisites
- A Vercel account
- GitHub, GitLab, or Bitbucket repository with your project

#### Steps

1. **Prepare your project for production**

   Update your `next.config.js` to include production optimizations:

   ```javascript
   module.exports = {
     reactStrictMode: true,
     swcMinify: true,
     // Other production optimizations
     productionBrowserSourceMaps: false, // Disable source maps for smaller bundles
   };
   ```

2. **Set up environment variables in Vercel**

   Add the following environment variables in your Vercel project settings:

   ```
   DATABASE_URL=your_production_database_url
   JWT_SECRET=your_production_jwt_secret
   ACCESS_TOKEN_EXPIRY=15m
   REFRESH_TOKEN_EXPIRY=7d
   NEXT_PUBLIC_APP_URL=https://your-production-domain.com
   ```

3. **Deploy to Vercel**

   ```bash
   # Install Vercel CLI
   npm install -g vercel

   # Login to Vercel
   vercel login

   # Deploy
   vercel
   ```

   Alternatively, connect your GitHub repository to Vercel for automatic deployments.

### 2. Docker Deployment

#### Prerequisites
- Docker and Docker Compose installed
- A server with sufficient resources

#### Steps

1. **Create a Dockerfile**

   ```dockerfile
   # Dockerfile
   FROM node:18-alpine AS builder

   WORKDIR /app

   # Install dependencies
   COPY package.json package-lock.json ./
   RUN npm ci

   # Copy all files
   COPY . .

   # Generate Prisma client
   RUN npx prisma generate

   # Build the application
   RUN npm run build

   # Production image
   FROM node:18-alpine AS runner

   WORKDIR /app

   ENV NODE_ENV=production

   # Copy necessary files
   COPY --from=builder /app/next.config.js ./
   COPY --from=builder /app/public ./public
   COPY --from=builder /app/.next ./.next
   COPY --from=builder /app/prisma ./prisma
   COPY --from=builder /app/node_modules ./node_modules
   COPY --from=builder /app/package.json ./

   # Expose the port
   EXPOSE 3000

   # Run the application
   CMD ["npm", "start"]
   ```

2. **Create a docker-compose.yml file**

   ```yaml
   version: '3.8'

   services:
     app:
       build: .
       ports:
         - "3000:3000"
       environment:
         - DATABASE_URL=postgresql://username:password@db:5432/smart_cms
         - JWT_SECRET=your_production_jwt_secret
         - ACCESS_TOKEN_EXPIRY=15m
         - REFRESH_TOKEN_EXPIRY=7d
         - NEXT_PUBLIC_APP_URL=https://your-production-domain.com
       depends_on:
         - db

     db:
       image: postgres:14
       restart: always
       environment:
         - POSTGRES_USER=username
         - POSTGRES_PASSWORD=password
         - POSTGRES_DB=smart_cms
       volumes:
         - postgres_/var/lib/postgresql/data
       ports:
         - "5432:5432"

   volumes:
     postgres_
   ```

3. **Deploy with Docker Compose**

   ```bash
   # Build and start the containers
   docker-compose up -d

   # Apply database migrations
   docker-compose exec app npx prisma migrate deploy

   # Seed the database (if needed)
   docker-compose exec app npx prisma db seed
   ```

### 3. Traditional VPS Deployment

#### Prerequisites
- A VPS server (Ubuntu/Debian recommended)
- Node.js installed
- PostgreSQL installed
- Nginx or Apache installed

#### Steps

1. **Set up the server**

   ```bash
   # Update packages
   sudo apt update && sudo apt upgrade -y

   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs

   # Install PostgreSQL
   sudo apt install -y postgresql postgresql-contrib

   # Install Nginx
   sudo apt install -y nginx
   ```

2. **Set up PostgreSQL**

   ```bash
   # Switch to postgres user
   sudo -i -u postgres

   # Create database and user
   createdb smart_cms
   psql -c "CREATE USER smart_cms_user WITH PASSWORD 'your_password';"
   psql -c "GRANT ALL PRIVILEGES ON DATABASE smart_cms TO smart_cms_user;"
   
   # Exit postgres user
   exit
   ```

3. **Clone and build the project**

   ```bash
   # Clone the repository
   git clone https://github.com/yourusername/smart-cms.git
   cd smart-cms

   # Install dependencies
   npm ci

   # Create .env file
   cp .env.example .env
   # Edit the .env file with production settings

   # Generate Prisma client
   npx prisma generate

   # Apply migrations
   npx prisma migrate deploy

   # Build the project
   npm run build
   ```

4. **Set up Nginx**

   Create a new Nginx site configuration:

   ```bash
   sudo nano /etc/nginx/sites-available/smart-cms
   ```

   Add the following configuration:

   ```nginx
   server {
       listen 80;
       server_name your-production-domain.com;

       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

   Enable the site:

   ```bash
   sudo ln -s /etc/nginx/sites-available/smart-cms /etc/nginx/sites-enabled/
   sudo nginx -t
   sudo systemctl restart nginx
   ```

5. **Set up PM2 for process management**

   ```bash
   # Install PM2
   sudo npm install -g pm2

   # Start the application
   cd smart-cms
   pm2 start npm --name "smart-cms" -- start

   # Make PM2 start on system boot
   pm2 startup
   sudo env PATH=$PATH:/usr/bin pm2 startup systemd -u your-user --hp /home/your-user
   pm2 save
   ```

6. **Set up SSL with Let's Encrypt**

   ```bash
   # Install Certbot
   sudo apt install -y certbot python3-certbot-nginx

   # Obtain SSL certificate
   sudo certbot --nginx -d your-production-domain.com

   # Test auto-renewal
   sudo certbot renew --dry-run
   ```

## Database Backup and Maintenance

### Regular Backups

Set up a cron job to regularly backup your PostgreSQL database:

```bash
# Create backup script
cat > backup-db.sh << 'EOL'
#!/bin/bash
BACKUP_DIR="/path/to/backups"
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="$BACKUP_DIR/smart_cms_$TIMESTAMP.sql"

# Create backup
pg_dump -U smart_cms_user -d smart_cms > $BACKUP_FILE

# Compress backup
gzip $BACKUP_FILE

# Delete backups older than 30 days
find $BACKUP_DIR -type f -name "*.sql.gz" -mtime +30 -delete
EOL

# Make script executable
chmod +x backup-db.sh

# Add cron job to run daily at 2 AM
(crontab -l 2>/dev/null; echo "0 2 * * * /path/to/backup-db.sh") | crontab -
```

### Database Migrations in Production

Always use Prisma Migrate for production migrations:

```bash
npx prisma migrate deploy
```

This command applies all pending migrations without prompting.

## Monitoring and Logging

### Set up application monitoring

1. **Use PM2 for basic monitoring**

   ```bash
   # View logs
   pm2 logs smart-cms

   # Monitor performance
   pm2 monit
   ```

2. **Set up centralized logging with Winston**

   Install Winston in your project:

   ```bash
   npm install winston
   ```

   Configure Winston in your application.

3. **Consider using a monitoring service**

   - Datadog
   - New Relic
   - Sentry (for error tracking)

## Security Best Practices

1. **Keep dependencies up to date**

   ```bash
   # Check for outdated packages
   npm outdated
   
   # Update packages
   npm update
   ```

2. **Implement rate limiting**

   Set up rate limiting in your Nginx configuration or with a middleware in your application.

3. **Set up security headers**

   Ensure your Next.js configuration includes security headers:

   ```javascript
   // next.config.js
   const securityHeaders = [
     {
       key: 'X-DNS-Prefetch-Control',
       value: 'on',
     },
     {
       key: 'Strict-Transport-Security',
       value: 'max-age=63072000; includeSubDomains; preload',
     },
     {
       key: 'X-XSS-Protection',
       value: '1; mode=block',
     },
     {
       key: 'X-Frame-Options',
       value: 'SAMEORIGIN',
     },
     {
       key: 'X-Content-Type-Options',
       value: 'nosniff',
     },
     {
       key: 'Referrer-Policy',
       value: 'origin-when-cross-origin',
     },
   ];

   module.exports = {
     // Other config
     async headers() {
       return [
         {
           source: '/(.*)',
           headers: securityHeaders,
         },
       ];
     },
   };
   ```

## CI/CD Setup

### GitHub Actions

Create a `.github/workflows/main.yml` file:

```yaml
name: CI/CD Pipeline

on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  build-and-test:
    runs-on: ubuntu-latest
    
    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_USER: postgres
          POSTGRES_PASSWORD: postgres
          POSTGRES_DB: test_db
        ports:
          - 5432:5432
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
    
    steps:
      - uses: actions/checkout@v2
      
      - name: Set up Node.js
        uses: actions/setup-node@v2
        with:
          node-version: '18'
          cache: 'npm'
          
      - name: Install dependencies
        run: npm ci
        
      - name: Generate Prisma Client
        run: npx prisma generate
        
      - name: Run linting
        run: npm run lint
        
      - name: Run tests
        run: npm test
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/test_db
          JWT_SECRET: test_secret
          
      - name: Build
        run: npm run build
        
  deploy:
    needs: build-and-test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to production
        uses: vercel/action@main
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          vercel-args: '--prod'
```

## Scaling Considerations

1. **Database Scaling**
   - Consider connection pooling with PgBouncer
   - Set up database replication for read-heavy workloads
   - Implement caching for frequent database queries

2. **Application Scaling**
   - Horizontal scaling with multiple application instances
   - Use a load balancer to distribute traffic
   - Implement caching for API responses

3. **Media Storage**
   - Use a CDN for serving media files
   - Consider using S3 or similar object storage for media files

## Conclusion

This deployment guide provides multiple options for deploying the Smart Content Management System to production environments. Choose the option that best fits your needs and infrastructure.

Remember to regularly:
- Backup your database
- Update dependencies
- Monitor application performance
- Review security practices

For additional help or troubleshooting, refer to the specific documentation for the technologies used in this project.
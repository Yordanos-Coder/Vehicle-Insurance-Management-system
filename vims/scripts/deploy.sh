#!/bin/bash

# VIMS Production Deployment Script
# This script automates the deployment process for the Vehicle Insurance Management System

set -e  # Exit on any error

echo "🚀 Starting VIMS Production Deployment..."

# Configuration
PROJECT_NAME="vims"
BACKUP_DIR="/var/backups/vims"
LOG_FILE="/var/log/vims-deploy.log"
DOCKER_COMPOSE_FILE="docker-compose.prod.yml"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1" | tee -a $LOG_FILE
}

error() {
    echo -e "${RED}[ERROR]${NC} $1" | tee -a $LOG_FILE
    exit 1
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1" | tee -a $LOG_FILE
}

info() {
    echo -e "${BLUE}[INFO]${NC} $1" | tee -a $LOG_FILE
}

# Check if running as root
check_root() {
    if [[ $EUID -eq 0 ]]; then
        error "This script should not be run as root for security reasons"
    fi
}

# Check prerequisites
check_prerequisites() {
    log "Checking prerequisites..."
    
    # Check if Docker is installed
    if ! command -v docker &> /dev/null; then
        error "Docker is not installed. Please install Docker first."
    fi
    
    # Check if Docker Compose is installed
    if ! command -v docker-compose &> /dev/null; then
        error "Docker Compose is not installed. Please install Docker Compose first."
    fi
    
    # Check if Git is installed
    if ! command -v git &> /dev/null; then
        error "Git is not installed. Please install Git first."
    fi
    
    # Check if Node.js is installed
    if ! command -v node &> /dev/null; then
        error "Node.js is not installed. Please install Node.js first."
    fi
    
    log "✅ All prerequisites are met"
}

# Create backup
create_backup() {
    log "Creating backup..."
    
    # Create backup directory if it doesn't exist
    sudo mkdir -p $BACKUP_DIR
    
    # Backup timestamp
    TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    BACKUP_FILE="$BACKUP_DIR/vims_backup_$TIMESTAMP.tar.gz"
    
    # Create backup of current deployment
    if [ -d "/opt/vims" ]; then
        sudo tar -czf $BACKUP_FILE -C /opt vims
        log "✅ Backup created: $BACKUP_FILE"
    else
        warning "No existing deployment found to backup"
    fi
}

# Pull latest code
pull_code() {
    log "Pulling latest code from repository..."
    
    if [ -d ".git" ]; then
        git fetch origin
        git reset --hard origin/main
        log "✅ Code updated from repository"
    else
        error "Not a git repository. Please clone the repository first."
    fi
}

# Install dependencies
install_dependencies() {
    log "Installing dependencies..."
    
    # Backend dependencies
    if [ -d "vims/backend" ]; then
        cd vims/backend
        npm ci --production
        cd ../..
        log "✅ Backend dependencies installed"
    fi
    
    # Frontend dependencies and build
    if [ -d "vims/frontend" ]; then
        cd vims/frontend
        npm ci
        npm run build
        cd ../..
        log "✅ Frontend built for production"
    fi
}

# Database migration
run_migrations() {
    log "Running database migrations..."
    
    # Run any pending migrations
    cd vims/backend
    if [ -f "scripts/migrate.js" ]; then
        node scripts/migrate.js
        log "✅ Database migrations completed"
    else
        warning "No migration script found"
    fi
    cd ../..
}

# Update environment configuration
update_environment() {
    log "Updating environment configuration..."
    
    # Copy production environment file
    if [ -f "vims/backend/.env.production" ]; then
        cp vims/backend/.env.production vims/backend/.env
        log "✅ Production environment configuration applied"
    else
        warning "Production environment file not found"
    fi
}

# Build and deploy with Docker
deploy_docker() {
    log "Building and deploying with Docker..."
    
    # Stop existing containers
    if [ -f "$DOCKER_COMPOSE_FILE" ]; then
        docker-compose -f $DOCKER_COMPOSE_FILE down
    fi
    
    # Build new images
    docker-compose -f $DOCKER_COMPOSE_FILE build --no-cache
    
    # Start services
    docker-compose -f $DOCKER_COMPOSE_FILE up -d
    
    log "✅ Docker deployment completed"
}

# Health check
health_check() {
    log "Performing health check..."
    
    # Wait for services to start
    sleep 30
    
    # Check backend health
    if curl -f http://localhost:5000/api/health > /dev/null 2>&1; then
        log "✅ Backend service is healthy"
    else
        error "Backend service health check failed"
    fi
    
    # Check frontend
    if curl -f http://localhost:3000 > /dev/null 2>&1; then
        log "✅ Frontend service is healthy"
    else
        error "Frontend service health check failed"
    fi
    
    # Check database connection
    cd vims/backend
    if node -e "require('./config/db.js').connectDB().then(() => console.log('DB OK')).catch(() => process.exit(1))"; then
        log "✅ Database connection is healthy"
    else
        error "Database connection failed"
    fi
    cd ../..
}

# Setup SSL certificates (Let's Encrypt)
setup_ssl() {
    log "Setting up SSL certificates..."
    
    if command -v certbot &> /dev/null; then
        # Obtain SSL certificate
        sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com --non-interactive --agree-tos --email admin@yourdomain.com
        log "✅ SSL certificates configured"
    else
        warning "Certbot not installed. SSL setup skipped."
    fi
}

# Setup monitoring
setup_monitoring() {
    log "Setting up monitoring..."
    
    # Setup log rotation
    sudo tee /etc/logrotate.d/vims > /dev/null <<EOF
/var/log/vims/*.log {
    daily
    missingok
    rotate 30
    compress
    delaycompress
    notifempty
    create 644 vims vims
    postrotate
        systemctl reload vims
    endscript
}
EOF
    
    log "✅ Monitoring and logging configured"
}

# Setup systemd service
setup_systemd() {
    log "Setting up systemd service..."
    
    sudo tee /etc/systemd/system/vims.service > /dev/null <<EOF
[Unit]
Description=Vehicle Insurance Management System
After=network.target

[Service]
Type=forking
User=vims
WorkingDirectory=/opt/vims
ExecStart=/usr/local/bin/docker-compose -f docker-compose.prod.yml up -d
ExecStop=/usr/local/bin/docker-compose -f docker-compose.prod.yml down
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
EOF
    
    sudo systemctl daemon-reload
    sudo systemctl enable vims
    
    log "✅ Systemd service configured"
}

# Cleanup old images and containers
cleanup() {
    log "Cleaning up old Docker images and containers..."
    
    # Remove unused images
    docker image prune -f
    
    # Remove unused containers
    docker container prune -f
    
    # Remove unused volumes
    docker volume prune -f
    
    log "✅ Cleanup completed"
}

# Send deployment notification
send_notification() {
    log "Sending deployment notification..."
    
    # Send email notification (if configured)
    if command -v mail &> /dev/null; then
        echo "VIMS deployment completed successfully at $(date)" | mail -s "VIMS Deployment Success" admin@yourdomain.com
    fi
    
    # Send Slack notification (if webhook configured)
    if [ ! -z "$SLACK_WEBHOOK_URL" ]; then
        curl -X POST -H 'Content-type: application/json' \
            --data '{"text":"🚀 VIMS deployment completed successfully!"}' \
            $SLACK_WEBHOOK_URL
    fi
    
    log "✅ Notifications sent"
}

# Main deployment function
main() {
    log "🚀 Starting VIMS deployment process..."
    
    check_root
    check_prerequisites
    create_backup
    pull_code
    install_dependencies
    update_environment
    run_migrations
    deploy_docker
    health_check
    setup_ssl
    setup_monitoring
    setup_systemd
    cleanup
    send_notification
    
    log "🎉 VIMS deployment completed successfully!"
    log "📊 Access your application at: https://yourdomain.com"
    log "🔧 Admin panel: https://yourdomain.com/admin"
    log "📚 API documentation: https://yourdomain.com/api/docs"
}

# Rollback function
rollback() {
    log "🔄 Starting rollback process..."
    
    # Find latest backup
    LATEST_BACKUP=$(ls -t $BACKUP_DIR/vims_backup_*.tar.gz 2>/dev/null | head -n1)
    
    if [ -z "$LATEST_BACKUP" ]; then
        error "No backup found for rollback"
    fi
    
    log "Rolling back to: $LATEST_BACKUP"
    
    # Stop current services
    docker-compose -f $DOCKER_COMPOSE_FILE down
    
    # Restore from backup
    sudo rm -rf /opt/vims
    sudo tar -xzf $LATEST_BACKUP -C /opt
    
    # Restart services
    cd /opt/vims
    docker-compose -f $DOCKER_COMPOSE_FILE up -d
    
    log "✅ Rollback completed"
}

# Parse command line arguments
case "${1:-deploy}" in
    "deploy")
        main
        ;;
    "rollback")
        rollback
        ;;
    "health")
        health_check
        ;;
    *)
        echo "Usage: $0 {deploy|rollback|health}"
        echo "  deploy   - Deploy the application"
        echo "  rollback - Rollback to previous version"
        echo "  health   - Check application health"
        exit 1
        ;;
esac
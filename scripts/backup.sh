#!/bin/bash

# ==========================================
# SCRIPT DE BACKUP AUTOMATIZADO - FINANÇAS
# ==========================================

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="./backups"
BACKUP_FILE="$BACKUP_DIR/db_backup_$TIMESTAMP.sql.gz"

mkdir -p $BACKUP_DIR

echo "📦 Iniciando backup do banco de dados financeiro..."

docker exec -t financas_postgres pg_dump -U financas_user financas_db | gzip > $BACKUP_FILE

if [ $? -eq 0 ]; then
  echo "✅ Backup concluído com sucesso: $BACKUP_FILE"
  # Retenção: Remover backups com mais de 30 dias
  find $BACKUP_DIR -type f -name "*.sql.gz" -mtime +30 -delete
else
  echo "❌ Erro ao realizar backup!"
  exit 1
fi

#!/bin/bash
# ──────────────────────────────────────────────────────────
#  update.sh — Mise à jour du site Afribox sur le VPS
#
#  Usage :
#    cd /opt/afribox-site
#    sudo ./update.sh
# ──────────────────────────────────────────────────────────
set -e

SITE_DIR="/opt/afribox-site"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

cd "$SITE_DIR"

echo "═══ Mise à jour Afribox ═══"

echo -e "\n${YELLOW}[1/4] git pull...${NC}"
git pull origin main

echo -e "\n${YELLOW}[2/4] Rebuild de l'image...${NC}"
docker compose -f docker-compose.prod.yml build --no-cache

echo -e "\n${YELLOW}[3/4] Redémarrage du conteneur...${NC}"
docker compose -f docker-compose.prod.yml up -d

echo -e "\n${YELLOW}[4/4] Nettoyage des images orphelines...${NC}"
docker image prune -f >/dev/null

echo -e "\n${GREEN}✔ Mise à jour terminée${NC}"
docker ps --format "table {{.Names}}\t{{.Status}}" | grep -E "afribox|NAMES"

echo ""
echo "Test rapide :"
curl -sI -m 5 https://afriboxlockers.com | head -3

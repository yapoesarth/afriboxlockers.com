#!/bin/bash
# ──────────────────────────────────────────────────────────
#  deploy.sh — Déploiement initial Afribox sur le VPS OVH
#
#  Prérequis (VPS) :
#    - Traefik en service dans /opt/infra/
#    - Réseau proxy-network existant
#    - DNS afriboxlockers.com → 51.210.15.48 (propagé)
#    - Repo cloné dans /opt/afribox-site
#
#  Usage :
#    cd /opt/afribox-site
#    sudo ./deploy.sh
# ──────────────────────────────────────────────────────────
set -e

SITE_DIR="/opt/afribox-site"
DOMAIN="afriboxlockers.com"

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "═══════════════════════════════════════════════"
echo "   DÉPLOIEMENT AFRIBOX — ${DOMAIN}"
echo "═══════════════════════════════════════════════"

# ── [1/6] Vérifications préalables ──
echo -e "\n${YELLOW}[1/6] Vérifications préalables...${NC}"

if [ "$(pwd)" != "$SITE_DIR" ]; then
    echo -e "${RED}ERREUR : Ce script doit être lancé depuis $SITE_DIR${NC}"
    exit 1
fi

if ! docker ps --format '{{.Names}}' | grep -q '^traefik$'; then
    echo -e "${RED}ERREUR : Traefik n'est pas en cours d'exécution !${NC}"
    echo "  Lance d'abord : cd /opt/infra && docker compose -f docker-compose.infra.yml up -d"
    exit 1
fi
echo -e "${GREEN}✔ Traefik en cours d'exécution${NC}"

if ! docker network ls --format '{{.Name}}' | grep -q '^proxy-network$'; then
    echo -e "${RED}ERREUR : Le réseau proxy-network n'existe pas !${NC}"
    exit 1
fi
echo -e "${GREEN}✔ Réseau proxy-network disponible${NC}"

# ── [2/6] Vérification DNS ──
echo -e "\n${YELLOW}[2/6] Vérification DNS...${NC}"
DNS_IP=$(dig +short "${DOMAIN}" @8.8.8.8 | head -1)
DNS_WWW=$(dig +short "www.${DOMAIN}" @8.8.8.8 | head -1)
VPS_IP=$(curl -s --max-time 5 https://api.ipify.org || echo "?")

echo "  ${DOMAIN}     → ${DNS_IP:-(non résolu)}"
echo "  www.${DOMAIN} → ${DNS_WWW:-(non résolu)}"
echo "  IP du VPS     → ${VPS_IP}"

if [ "$DNS_IP" = "$VPS_IP" ] && [ "$DNS_WWW" = "$VPS_IP" ]; then
    echo -e "${GREEN}✔ DNS correctement configuré${NC}"
else
    echo -e "${YELLOW}⚠ DNS pas encore propagé ou mal configuré${NC}"
    read -p "  Continuer quand même ? (le certificat SSL échouera tant que le DNS n'est pas propagé) [y/N] " REPLY
    [[ "$REPLY" != "y" && "$REPLY" != "Y" ]] && { echo "Abandon."; exit 0; }
fi

# ── [3/6] Build de l'image ──
echo -e "\n${YELLOW}[3/6] Build de l'image nginx...${NC}"
docker compose -f docker-compose.prod.yml build --no-cache

# ── [4/6] Lancement du service ──
echo -e "\n${YELLOW}[4/6] Lancement du conteneur afribox-web...${NC}"
docker compose -f docker-compose.prod.yml up -d

# ── Lien symbolique (convention WCA) ──
if [ ! -L "docker-compose.yml" ]; then
    [ -f "docker-compose.yml" ] && rm -f docker-compose.yml
    ln -sf docker-compose.prod.yml docker-compose.yml
    echo -e "${GREEN}✔ Lien symbolique docker-compose.yml → docker-compose.prod.yml créé${NC}"
fi

# ── [5/6] Forcer Traefik à redécouvrir ──
echo -e "\n${YELLOW}[5/6] Redémarrage de Traefik (redécouverte des labels)...${NC}"
docker restart traefik
sleep 4
echo -e "${GREEN}✔ Traefik redémarré${NC}"

# ── [6/6] Vérifications post-déploiement ──
echo -e "\n${YELLOW}[6/6] Vérifications post-déploiement...${NC}"
echo ""
echo "Conteneurs :"
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}" | grep -E "afribox|traefik|NAMES"

echo ""
echo "Test HTTPS (peut prendre ~30s à 2min pour le 1er certificat Let's Encrypt) :"
for i in 1 2 3 4 5; do
    if curl -sIf -m 8 "https://${DOMAIN}" >/dev/null 2>&1; then
        echo -e "${GREEN}✔ https://${DOMAIN} répond${NC}"
        curl -sI -m 5 "https://${DOMAIN}" | head -3
        break
    fi
    echo "  Tentative $i/5 — pas encore prêt, attente 15s..."
    sleep 15
done

echo ""
echo "Redirection www → non-www :"
curl -sI -m 5 "https://www.${DOMAIN}" 2>/dev/null | grep -iE "^(HTTP|location)" || echo "  (pas encore prête)"

echo ""
echo "═══════════════════════════════════════════════"
echo -e "${GREEN}DÉPLOIEMENT TERMINÉ${NC}"
echo ""
echo "→ Production : https://${DOMAIN}"
echo "→ Logs       : docker logs afribox-web --tail 50"
echo "→ Rebuild    : sudo ./update.sh"
echo "═══════════════════════════════════════════════"

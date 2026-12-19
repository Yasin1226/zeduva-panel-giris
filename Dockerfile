# Sitenin oldugu sunucuya tasimak icin: yalniz site/ klasorunu sunan kucuk bir nginx.
#   docker build -t zeduva-panel-giris .
#   docker run -d -p 8080:80 zeduva-panel-giris
# Sunucunun onunde https (Coolify / ters vekil) olmali: Microsoft yalniz https donus adresine yollar.
FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY site/ /usr/share/nginx/html/

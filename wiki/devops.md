

# Сборка

Сбор образа приложения
docker build -f Dockerfile.back -t ets-back:latest . (--no-cache если пересобрать все внутри контейнера)
Запуск тесовый
docker run -p 3000:3000 -e NODE_ENV=production ets-back:latest

# Тегирование

docker tag ets-back:latest registry.gitlab.com/nikaglichev/ets/ets-back:latest
docker tag ets-back:latest registry.gitlab.com/nikaglichev/ets/ets-back:v1.0.0

# Отправка

docker push registry.gitlab.com/nikaglichev/ets/ets-back:latest
docker push registry.gitlab.com/nikaglichev/ets/ets-back:v1.0.0

установка k3s в качестве worker машины

curl -sfL https://get.k3s.io | INSTALL_K3S_EXEC="agent --server https://10.0.20.150:6443 --token K10496e1bd3fc73b193fdd1d4dae9df88fa7de28e230a738b3bed03fe8b4183ae3e::server:c4f392b9f566154dfc3a3a98eee5aa4d" sh -

kubectl create secret docker-registry gitlab-registry-secret \
 --docker-server=registry.gitlab.com \
 --docker-username=nikaglichev \
 --docker-password=glpat-YICR0snbjSM1nbKZFChyQW86MQp1Ojhoc29hCw.01.121642ooa \
 --docker-email=nikaglichev@gmail.com

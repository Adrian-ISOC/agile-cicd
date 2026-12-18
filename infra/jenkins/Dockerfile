# Imagen de Jenkins con Docker CLI y plugins preinstalados (infraestructura como código)
FROM jenkins/jenkins:lts-jdk21

USER root
# Cliente Docker para construir imágenes usando el daemon del host (Docker-out-of-Docker)
COPY --from=docker:27-cli /usr/local/bin/docker /usr/local/bin/docker

USER jenkins
COPY plugins.txt /usr/share/jenkins/ref/plugins.txt
RUN jenkins-plugin-cli --plugin-file /usr/share/jenkins/ref/plugins.txt

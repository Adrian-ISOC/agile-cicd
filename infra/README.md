# Infraestructura local (Jenkins + SonarQube)

## 1. Levantar los servicios

```bash
docker compose -f infra/docker-compose.yml up -d --build
docker exec jenkins cat /var/jenkins_home/secrets/initialAdminPassword
```

- Jenkins: http://localhost:8080 (pegar la contraseña inicial, crear usuario admin; los plugins ya vienen instalados)
- SonarQube: http://localhost:9000 (admin / admin, pide cambiarla al entrar)

## 2. SonarQube

1. My Account > Security > generar token de tipo *Global Analysis Token*.
2. Administration > Configuration > Webhooks > Create: `http://jenkins:8080/sonarqube-webhook/`.

## 3. Jenkins

1. Manage Jenkins > Credentials > (global) > Add:
   - `dockerhub-credentials`: *Username with password* (usuario DockerHub + access token).
   - `sonarqube-token`: *Secret text* (token de SonarQube).
2. Manage Jenkins > System > SonarQube servers: nombre `sonarqube`, URL `http://sonarqube:9000`, token `sonarqube-token`.
3. Manage Jenkins > Tools > SonarQube Scanner installations: nombre `SonarScanner`, instalar automáticamente.
4. New Item > *Multibranch Pipeline* (o *Pipeline* desde SCM) apuntando al repositorio de GitHub, script `Jenkinsfile`.
5. Ejecutar con el parámetro `DOCKERHUB_NAMESPACE` = usuario de DockerHub.

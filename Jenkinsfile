// Pipeline declarativo CI/CD - Agiles Tasks API (CESA7000)
//
// Requisitos en Jenkins (ver infra/README.md):
//   - Plugins: Pipeline, Git, Docker Pipeline, SonarQube Scanner, JUnit, Credentials Binding, Timestamper
//   - Credencial "dockerhub-credentials" (usuario + access token de DockerHub)
//   - Servidor SonarQube llamado "sonarqube" (Manage Jenkins > System) con su token
//   - Herramienta "SonarScanner" (Manage Jenkins > Tools > SonarQube Scanner, instalación automática)
//   - Docker CLI disponible en el agente y acceso al socket del daemon

pipeline {
    agent any

    parameters {
        string(name: 'DOCKERHUB_NAMESPACE', defaultValue: 'adriandoc1999',
               description: 'Usuario u organización de DockerHub donde se publica la imagen')
        booleanParam(name: 'PUSH_IMAGE', defaultValue: true,
                     description: 'Publicar la imagen en DockerHub al terminar')
    }

    environment {
        IMAGE_NAME    = "${params.DOCKERHUB_NAMESPACE}/agiles-tasks-api"
        IMAGE_TAG     = "${env.BUILD_NUMBER}"
        TRIVY_VERSION = '0.58.1'
    }

    options {
        timestamps()
        timeout(time: 30, unit: 'MINUTES')
        buildDiscarder(logRotator(numToKeepStr: '15'))
        disableConcurrentBuilds()
    }

    stages {
        stage('Clonado del repositorio') {
            steps {
                checkout scm
                script {
                    env.GIT_SHORT = sh(script: 'git rev-parse --short HEAD', returnStdout: true).trim()
                }
                echo "Rama: ${env.BRANCH_NAME ?: 'main'} - commit ${env.GIT_SHORT}"
            }
        }

        stage('Pruebas automatizadas') {
            agent {
                docker {
                    image 'node:24-alpine'
                    reuseNode true
                }
            }
            steps {
                sh 'node --version && npm --version'
                sh 'npm ci --no-audit --no-fund'
                sh 'npm test'
            }
            post {
                always {
                    junit allowEmptyResults: false, testResults: 'reports/junit.xml'
                    archiveArtifacts artifacts: 'coverage/lcov.info', allowEmptyArchive: true
                }
            }
        }

        stage('Análisis SonarQube') {
            steps {
                script {
                    def scannerHome = tool 'SonarScanner'
                    withSonarQubeEnv('sonarqube') {
                        // maxspace: con poca RAM el analizador JS (Node) no arrancaba en 300 s
                        sh "${scannerHome}/bin/sonar-scanner -Dsonar.projectVersion=${IMAGE_TAG} -Dsonar.javascript.node.maxspace=1024"
                    }
                }
            }
        }

        stage('Quality Gate') {
            steps {
                timeout(time: 5, unit: 'MINUTES') {
                    // Requiere el webhook de SonarQube apuntando a http://jenkins:8080/sonarqube-webhook/
                    waitForQualityGate abortPipeline: true
                }
            }
        }

        stage('Build imagen Docker') {
            steps {
                sh """
                    docker build \
                      --build-arg APP_VERSION=${IMAGE_TAG} \
                      -t ${IMAGE_NAME}:${IMAGE_TAG} \
                      -t ${IMAGE_NAME}:latest .
                """
                sh "docker image ls ${IMAGE_NAME}"
            }
        }

        stage('Escaneo Trivy') {
            steps {
                // Reporte completo (informativo) y luego falla si hay CVEs CRITICAL con parche disponible
                sh """
                    docker run --rm \
                      -v /var/run/docker.sock:/var/run/docker.sock \
                      -v trivy-cache:/root/.cache/ \
                      aquasec/trivy:${TRIVY_VERSION} image \
                      --scanners vuln --severity HIGH,CRITICAL --exit-code 0 \
                      --format table ${IMAGE_NAME}:${IMAGE_TAG} | tee trivy-report.txt
                """
                sh """
                    docker run --rm \
                      -v /var/run/docker.sock:/var/run/docker.sock \
                      -v trivy-cache:/root/.cache/ \
                      aquasec/trivy:${TRIVY_VERSION} image \
                      --scanners vuln --severity CRITICAL --ignore-unfixed --exit-code 1 \
                      ${IMAGE_NAME}:${IMAGE_TAG}
                """
            }
            post {
                always {
                    archiveArtifacts artifacts: 'trivy-report.txt', allowEmptyArchive: true
                }
            }
        }

        stage('Push a DockerHub') {
            when {
                allOf {
                    expression { params.PUSH_IMAGE }
                    anyOf { branch 'main'; expression { env.BRANCH_NAME == null } }
                }
            }
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials',
                                                  usernameVariable: 'DOCKER_USER',
                                                  passwordVariable: 'DOCKER_TOKEN')]) {
                    sh 'echo "$DOCKER_TOKEN" | docker login -u "$DOCKER_USER" --password-stdin'
                    sh "docker push ${IMAGE_NAME}:${IMAGE_TAG}"
                    sh "docker push ${IMAGE_NAME}:latest"
                }
            }
            post {
                always {
                    sh 'docker logout || true'
                }
            }
        }
    }

    post {
        success {
            echo "Pipeline OK: ${IMAGE_NAME}:${IMAGE_TAG} (commit ${env.GIT_SHORT})"
        }
        failure {
            echo 'Pipeline fallido: revisar la etapa marcada en rojo y sus logs.'
        }
        always {
            sh "docker image rm ${IMAGE_NAME}:${IMAGE_TAG} ${IMAGE_NAME}:latest || true"
        }
    }
}

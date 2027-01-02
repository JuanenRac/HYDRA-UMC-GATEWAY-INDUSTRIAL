<!-- =============================================================================
HYDRA-UMC-GATEWAY-INDUSTRIAL - Single status surface in front of the industrial bridges
Copyright (C) JuanenRac (Electro Hobby 3D) <electrohobby3d@gmail.com>
GPL-3.0-or-later - see LICENSE
============================================================================= -->

<p align="center">
  <img src="images/HYDRA_UMC_BANNER.svg" alt="HYDRA-UMC-GATEWAY-INDUSTRIAL banner" width="100%">
</p>

# 🌐 HYDRA-UMC-GATEWAY-INDUSTRIAL

<p align="center"><a href="README.md">🇺🇸 English</a> | <a href="README_spa.md">🇪🇸 Español</a> | <a href="README_fra.md">🇫🇷 Français</a> | <a href="README_ita.md">🇮🇹 Italiano</a> | <a href="README_deu.md">🇩🇪 Deutsch</a> | <a href="README_zho.md">🇨🇳 简体中文</a> | <a href="README_jpn.md">🇯🇵 日本語</a> | 🇵🇹 <b>Português</b></p>

### 🏭 Ponte de interoperabilidade Indústria 4.0 para padrões de fábrica

<p align="center">
  <img src="https://img.shields.io/badge/License-GPL%203.0--or--later-blue.svg" alt="GPL 3.0 or later">
  <img src="https://img.shields.io/badge/Standard-Industry%204.0-blue.svg" alt="Standard">
  <img src="https://img.shields.io/badge/Security-TLS%20and%20mTLS%20optional%2C%20off%20by%20default-orange.svg" alt="Security">
  <img src="https://img.shields.io/badge/Protocols-OPC--UA%20%2F%20MQTT%20%2F%20MTConnect-orange.svg" alt="Protocols">
  <img src="https://img.shields.io/badge/Tests-323%20passing-2ea44f.svg" alt="Tests">
  <img src="https://img.shields.io/badge/Version-0.2.5-0f6cbd.svg" alt="Version">
  <img src="https://img.shields.io/badge/Maturity-functional-0F6CBD.svg" alt="Maturity">
</p>

---

> **Estado de segurança (safety e security):** este ecossistema não é um sistema de segurança certificado. Ainda não existe um caminho de E-STOP por hardware, nem limites ou interlocks impostos pelo firmware; os comandos de movimento moveram e pararam máquinas reais em bancada: um braço Parol6 com o seu próprio firmware, uma impressora 3D, uma CNC e uma máquina pick and place (nunca um laser); existe uma cadeia de paragem por CAN escrita, mas só foi testada num computador, e nenhuma paragem aqui é uma função de segurança; as imagens de firmware são verificadas com CRC-32 e uma assinatura Ed25519, e uma compilação de versão recusa as chaves de desenvolvimento publicadas (os bootloaders do URTC atrás do relé já não usam uma chave partilhada: a placa principal verifica um registo Ed25519 contra uma tabela de chaves públicas, e uma placa de expansão só instala uma imagem quando a placa principal lhe confirmou essa imagem exata); TLS e TLS mútuo são opcionais e estão desativados por defeito; nenhuma placa própria foi ainda montada ou testada. Leia a [base de segurança](https://github.com/JuanenRac/HYDRA-UMC-DOCS/blob/main/docs/SECURITY_BASELINE.md) e o [modelo de ameaças](https://github.com/JuanenRac/HYDRA-UMC-DOCS/blob/main/docs/THREAT_MODEL.md) antes de confiar em qualquer afirmação aqui para a segurança de uma pessoa.

---

## 📋 Num relance

| | |
|---|---|
| Versão | `0.2.5` |
| Maturidade | Funcional |
| Testes | 323 (`npm test`) |
| Tecnologia | Node.js / Express / real TCP/HTTP reachability probes |
| Destino | O Raspberry Pi CM5 de uma célula HYDRA-UMC |
| Em hardware real | Só simulado: testado com emuladores, dublês de teste ou simuladores; não há registo de execução em hardware real para esta versão |

**Ir para:** [Visão geral](#-visão-geral) · [Arquitetura](#-arquitetura) · [Configuração](#-configuração) · [Início rápido](#-início-rápido) · [Testes](#-testes) · [Estrutura do repositório](#-estrutura-do-repositório) · [Projetos relacionados](#-projetos-relacionados)

## 🚦 Estado do projeto

Cada linha é uma parte deste repositório e a luz diz até onde chega hoje. É escrita com o que o repositório consegue demonstrar (testes, compilações, execuções), não com o que está previsto.

🟢 Feito e verificado · 🟡 Funciona, com limites conhecidos · 🟠 Feito a meio ou ainda por verificar · 🔴 Por fazer ou a não funcionar

| Área | Estado | O que significa aqui |
|---|---|---|
| Software | 🟡 | Funciona para o seu propósito principal; a verificação de honestidade deste README lista o que ainda falta |
| Testes | 🟢 | 323 testes automáticos, executados a cada alteração |
| Hardware real | 🟠 | Só simulado: testado com emuladores, dublês de teste ou simuladores; não há registo de execução em hardware real para esta versão |
| Interface e protocolos | 🟡 | As rotas ou mensagens que oferece estão documentadas e testadas com um cliente; ainda nem todos os clientes as usaram |
| Integração | 🟠 | As suas mensagens e rotas são verificadas contra os contratos partilhados do SDK; ainda não funcionou em conjunto com o equipamento real |
| Segurança | 🟡 | O controlo de acesso, os limites de entrada ou as assinaturas estão implementados e testados num computador; ninguém fora do projeto os reviu |
| Implantação | 🟠 | Publicado como release; instalá-lo numa máquina limpa está documentado mas não registado |
| Operação | 🟡 | Expõe /metrics no formato de texto do Prometheus com um resumo de saúde; ainda não está ligado a um painel de monitorização |
| Paragem e segurança | 🟠 | Uma parte do caminho de paragem está implementada e testada com simuladores; o resto ainda não está ligado, pelo que não se pode contar com este programa para parar sozinho o equipamento |
| Protocolo do equipamento | 🟠 | Fala o protocolo do seu equipamento; verificado só com simuladores e dobles de teste, nunca com a máquina real |
| Documentação | 🟢 | README em oito idiomas, verificado contra o manifesto a cada alteração |

## 🎯 Visão geral

O **HYDRA-UMC-GATEWAY-INDUSTRIAL** é a ponte de comunicação entre o ecossistema HYDRA-UMC e os padrões industriais externos. Permite que a microfábrica interaja com PLCs de terceiros, sistemas SCADA e plataformas IIoT na nuvem.

Hoje é a superfície de estado única à frente do servidor OPC-UA, do broker MQTT e do adaptador MTConnect: verifica que cada um está a funcionar e responde, e aceita um conjunto de comandos permitidos cujo único efeito é verificar que o destino é alcançável. Traduzir o estado interno dos robôs para os seus espaços de endereços está previsto, para que o enxame Hydra nunca seja uma ilha isolada na fábrica.

### Funcionalidades principais:
* 🌐 **Suporte multipadrão:** Interfaces OPC-UA, MQTT e MTConnect integradas.
* 🛡️ **Segurança industrial:** TLS 1.2+ real na própria API HTTP deste gateway, opcional através de ficheiros de certificado reais (`TLS_CERT_PATH`/`TLS_KEY_PATH`); acrescentar `TLS_CLIENT_CA_PATH` converte-o em TLS mútuo real, recusando o próprio handshake TLS a qualquer chamador sem um certificado assinado por essa CA - veja [`docs/API.md`](docs/API.md#security-tls--mutual-tls).
* 🔬 **Verificações mais profundas e controlos opcionais:** `GATEWAY_PROBE_MODE=protocol` faz o `GET /status` falar cada protocolo (um Hello OPC UA tem de ser reconhecido, um CONNECT MQTT respondido, o `/probe` do MTConnect tem de ser um documento de dispositivo) em vez de só abrir uma ligação TCP; `GATEWAY_STRICT_TARGETS=1` verifica que um destino é um NodeId ou um caminho do agente; `GATEWAY_REQUIRE_TLS_FOR_AUTH=1` recusa credenciais por HTTP simples vindas de outra máquina; `GATEWAY_CERT_ALLOWED_CN` deixa um certificado de cliente verificado dar ordens sem token; `GATEWAY_METRICS=1` serve `GET /metrics`. Cada resposta traz cabeçalhos de segurança e uma paragem fecha limpamente o registo de auditoria. Tudo desligado por defeito, exceto os cabeçalhos. *(implementado)*
* 🔄 **Mapeamento de estado:** Tradução em tempo real do estado JSON interno da Hydra para espaços de endereços industriais padronizados. *(planeado: hoje o gateway agrega a acessibilidade dos três serviços e não traduz dados)*
* ⚡ **Alta fiabilidade:** Ponte leve dedicada otimizada para funcionamento industrial 24/7.
* 🚦 **Real v0 - Lista de comandos permitidos + contrapressão:** `POST /command` é controlado por uma lista de permissões por protocolo (negar por defeito), um limite de concorrência e um tempo-limite reais - veja a "Verificação de honestidade" abaixo para saber exatamente o que se impõe hoje.
* 🔐 **Autenticação do chamador em cada comando:** `POST /command` aceita também um `GATEWAY_JWT_SECRET` opcional - uma vez definido, cada pedido precisa de um `Authorization: Bearer <token>` válido (HS256, algoritmo fixado explicitamente) ou é rejeitado antes de chegar à lista de permissões. Independente do mTLS: isto identifica QUEM emitiu o comando, o mTLS (quando configurado) identifica o par TLS.
* 🎫 **Scopes por protocolo e operação:** um token tem de nomear em `scope` o que pode fazer (`mqtt:publish`, `opc-ua:read`, `mtconnect:read`, `<protocolo>:*` ou `*`); um token válido sem o scope do comando é recusado com 403. `GATEWAY_REQUIRE_SCOPES=0` aceita qualquer token válido, e `GATEWAY_CERT_SCOPES` dá scopes a um certificado de cliente listado. O ficheiro compose publica o broker MQTT apenas com TLS (`MQTT_TLS_DIR`). *(implementado)*
* 🧱 **Política de produção e resultados honestos:** O gateway recusa-se a arrancar, em qualquer ambiente (o compose define `NODE_ENV=production`), sem um `GATEWAY_JWT_SECRET` real (32+ caracteres, não de exemplo; `GATEWAY_ALLOW_ANONYMOUS=1` diz de propósito que é um gateway aberto de laboratório). O executor por defeito só sonda o filho, pelo que responde `501` com o resultado `probe_only` (não se executou nada) em vez de `accepted`; um `publish` MQTT só pode ir para o espaço próprio do gateway (`hydra/gateway/#`, ou `GATEWAY_MQTT_PUBLISH_TOPICS`) e nunca para um tópico de comandos de uma ponte (`hydra/bridges/...`) nem para `$SYS`; `GATEWAY_BIND_HOST` escolhe a interface. Os tokens têm de trazer `exp` e `sub` (e `aud` se `GATEWAY_JWT_AUDIENCE` estiver definido); o gateway escuta em 127.0.0.1, salvo se `GATEWAY_BIND_HOST` disser outra coisa. *(implementado)*
* 🔏 **A cadeia de auditoria da porta de escrita é assinada e pode ser guardada em disco:** com as escritas ligadas, cada registo leva uma assinatura HMAC-SHA256 (`GATEWAY_WRITE_AUDIT_KEY_FILE`), `GET /command/write-audit` responde com a cabeça da cadeia para se notar uma cauda cortada, e `GATEWAY_WRITE_AUDIT_FILE` guarda os registos entre reinícios; nenhuma escrita é aceite quando um registo não pode ser escrito. Continua a não haver um executor que escreva num PLC real; o contrato que ele tem de cumprir está em `docs/API.md`.

**Verificação de honestidade - o que realmente funciona hoje:** `POST /command { protocol, operation, target }` é real: a operação tem de estar explicitamente permitida para o seu protocolo (`403` se não - a v0 só permite operações de tipo leitura/publicação, nada que escreva num PLC em funcionamento), não correm mais do que um número limitado de comandos ao mesmo tempo (`429` acima disso), e um comando que não termina a tempo é reportado como expirado (`504`) em vez de ficar pendurado. O caminho de execução por defeito reutiliza as sondas de acessibilidade reais deste projeto - honesto quanto a ficar aquém de uma escrita real ao nível do protocolo OPC-UA/MQTT/MTConnect, já que nenhum dos três filhos expõe ainda uma API de comandos real. Sem `GATEWAY_JWT_SECRET` o gateway recusa-se a arrancar, a menos que `GATEWAY_ALLOW_ANONYMOUS=1` diga de propósito que é um gateway aberto de laboratório: nesse caso `POST /command` não tem qualquer autenticação do chamador para além da própria lista de permissões, e o cartaz de arranque indica-o em texto simples. Veja o `CHANGELOG.md` para saber exatamente o que foi entregue.

## 🧩 Papel no HYDRA-UMC

O **HYDRA-UMC-GATEWAY-INDUSTRIAL** é a superfície de estado única à frente do `HYDRA-UMC-OPCUA-SERVER`, do `HYDRA-UMC-MQTT-BROKER` e do `HYDRA-UMC-MTCONNECT-ADAPTER`: verifica se cada um responde e aceita apenas um conjunto permitido de comandos cujo efeito é uma verificação de alcance. Nunca move uma máquina.

> **Plataforma:** onde este README diz CM5, refere-se ao banco piloto que funciona hoje; a plataforma objetivo do HYDRA-UMC é uma NVIDIA Jetson Orin NX de 16 GB, um desenho que não foi construído nem testado.

## 🏛️ Arquitetura

<p align="center">
  <img src="images/architecture.svg" alt="HYDRA-UMC-GATEWAY-INDUSTRIAL architecture" width="100%">
</p>

<details>
<summary>Versão em texto do diagrama (Mermaid)</summary>

```mermaid
flowchart LR
    INTERNAL["HYDRA-UMC Ecosystem (Internal API)"] --> GATEWAY["HYDRA-GATEWAY-INDUSTRIAL"]
    GATEWAY --> OPC["OPC-UA Server (PLCs)"]
    GATEWAY --> MQTT["MQTT Broker (IIoT / Cloud)"]
    GATEWAY --> MT["MTConnect Adapter (SCADA)"]
    OPC --> EXT["Factory Network"]
    MQTT --> EXT
    MT --> EXT
```

</details>

### ARQUITETURA E DECISÕES DE DESENHO

* **Porque este é o pai de integração, e não um par, dos seus 3 filhos.** O HYDRA-UMC-OPCUA-SERVER, o HYDRA-UMC-MQTT-BROKER e o HYDRA-UMC-MTCONNECT-ADAPTER traduzem todos o MESMO estado do HYDRA-UMC-SERVER para 3 protocolos industriais diferentes - ter a lógica partilhada de encaminhamento/autenticação num só sítio evita 3 traduções independentes, e potencialmente inconsistentes, do mesmo estado.
* **Porque 3 adaptadores de protocolo separados e não um gateway que faz tudo.** OPC-UA, MQTT e MTConnect são estruturalmente diferentes (espaço de endereços vs. tópicos pub/sub vs. fluxos XML de dispositivo/agente) - um processo por protocolo significa que um cliente MQTT lento ou avariado nunca afeta o OPC-UA, e cada um pode ser ativado/desativado de forma independente por implantação.
* **Porque o ponto de entrada só imprime identidade/versão e fica a escutar depois de um listener de verificação de saúde arrancar.** Fase de andaimes: provar que o processo arranca e se mantém (não apenas corre e sai, ao contrário da maioria dos outros esqueletos Node deste ecossistema) precede a lógica real de tradução de protocolos, já que um gateway real é por natureza um serviço de longa duração.
* **Como isto se encaixa no resto do ecossistema.** O pai de integração da família de Gateway Industrial - expõe o estado do próprio HYDRA-UMC-SERVER a sistemas do chão de fábrica (MES/SCADA/historiadores) que falam OPC-UA, MQTT ou MTConnect em vez da API REST/WebSocket do próprio ecossistema.
* **`GET /health` é uma sonda de vida rápida e separada - o `GET /status` já não se usa para isso.** O `/status` é um diagnóstico profundo genuíno que pode legitimamente demorar ~2s por filho inacessível; apontado diretamente a ele, o verificador de todo o ecossistema `/api/ecosystem/status` do HYDRA-UMC-SERVER (que reserva só ~800ms por sonda) dava este gateway como EM BAIXO sempre que os seus filhos estavam inacessíveis, embora o processo do gateway estivesse saudável. O `/health` responde `{ gateway, version, status: "ok" }` sem qualquer sonda a jusante, e o `service.health_path` do `hydra-umc.project.json` aponta para ele em vez de `/status`.
* **O `GET /status` faz uma verificação real e em direto em cada pedido.** O `src/probes.ts` faz uma ligação TCP real para OPC-UA/MQTT e um `GET` HTTP real para o MTConnect contra cada filho - `reachable`/`latencyMs`/`error` por filho e um `allReachable` agregado calculam-se no momento do pedido, não se devolvem de uma lista em cache ou estática. Verificado de ponta a ponta: arrancaram-se os três filhos reais, o `/status` deu-os todos como acessíveis, matou-se depois um e a chamada `/status` seguinte passou corretamente só esse filho a inacessível com um `ECONNREFUSED` real. O anfitrião/porta/URL de cada filho são configuráveis por variáveis de ambiente, com por defeito os nomes de serviço exatos que o `docker-compose.yml` já usa.
* **Porque a lista de permissões do `POST /command` nega por defeito e não permite por defeito.** Um gateway industrial que encaminha qualquer cadeia de operação que lhe entreguem é um risco no momento em que um filho expõe um caminho de escrita real - partir de "nada é permitido a menos que esteja listado" significa que acrescentar uma operação perigosa (uma escrita de nó OPC-UA, uma publicação MQTT retida de configuração) é sempre uma decisão deliberada e revisável mais tarde, nunca um valor por defeito acidental hoje.
* **Porque a autorização se verifica antes da contrapressão em `CommandDispatcher.dispatch()`.** Um comando não autorizado tem de ser rejeitado da mesma forma independentemente de quão ocupado esteja o gateway - se a capacidade se verificasse primeiro, uma operação não permitida poderia ocasionalmente passar como "accepted" (por acaso havia uma vaga livre) ou ocasionalmente parecer "apenas ocupado" (não havia), revelando informação de tempo sobre a carga do gateway numa decisão que deveria ser puramente de autorização.
* **Porque o executor de comandos por defeito reutiliza as sondas de acessibilidade em vez de um esboço que tem sempre sucesso.** O `src/probes.ts` já responde "este filho está mesmo lá" a sério - reutilizá-lo faz o `POST /command` falhar de forma honesta (`502 downstream_unreachable`) contra um filho em baixo, e responder `501 probe_only` contra um filho acessível (o filho respondeu, mas não se executou nada), em vez de reportar `accepted` por um comando que nunca poderia ter ido a lado nenhum.

### INTEGRAR AS 3 PONTES FILHAS

Este é um repositório de integração real, não apenas documentação - o `docker-compose.yml` levanta este Gateway junto dos seus três filhos (**HYDRA-UMC-OPCUA-SERVER**, **HYDRA-UMC-MQTT-BROKER**, **HYDRA-UMC-MTCONNECT-ADAPTER**) como uma só rede Docker, assumindo que os quatro repositórios estão clonados como pastas irmãs (a disposição que a organização do ecossistema no GitHub já usa). O compose exige um `.env` com `GATEWAY_JWT_SECRET`, `MQTT_AUTH_JSON` e `MQTT_ACL_JSON` (veja `.env.example`): um gateway e um broker de produção não arrancam abertos.

```bash
docker compose up --build
```

Isto inicia os 4 serviços nas mesmas portas a que cada um já se liga isoladamente: este Gateway em `8000`, OPC-UA em `4840`, MQTT em `1883`, MTConnect em `5000`. `GET http://localhost:8000/status` reporta a versão do próprio Gateway e que filhos espera alcançar.

## 🖼️ Capturas de ecrã

Capturadas numa bancada de testes com dados de exemplo inventados e sem qualquer instalação real por trás.

<p align="center">
  <img src="images/screenshots/api.png" alt="Estado do gateway" width="100%">
</p>

<p align="center"><em>`/status` indica que serviços industriais respondem, e um comando sem token é recusado.</em></p>

## ⚙️ Configuração

A porta de escuta é lida primeiro de `HYDRA_UMC_GATEWAY_PORT`. O `PORT` partilhado continua a valer como último recurso e mostra um aviso, para que um ficheiro de ambiente partilhado por vários serviços não possa mudar o gateway para a porta de outro serviço por acidente; a verificação de saúde do contentor segue a mesma ordem.

Um adaptador Modbus TCP, desativado até `GATEWAY_MODBUS_MAP_FILE` indicar um mapa declarativo de dispositivos e registos: `POST /command` com o protocolo `Modbus` lê um registo pelo nome (`modbus:<dispositivo>/<registo>`), escalado para unidades de engenharia. Escrever é diferente e mais rigoroso: exige `GATEWAY_WRITES=1`, um registo que o mapa declare escrevível com o seu próprio mínimo e máximo, os dois passos e a verificação do estado da célula da porta de escrita, o papel `admin` no token, e o valor é lido de volta do dispositivo; um valor que não volta é indicado como `write_unverified`, nunca como aceite. `GATEWAY_JOURNAL_URL` envia cada ordem para o HYDRA-UMC-DATALAKE como uma cronologia consultável (`GET /command/journal` lista as mais recentes), e `GATEWAY_STATUS_STREAM=1` serve `GET /status/stream`, que empurra uma alteração de alcançabilidade como evento Server-Sent em vez de obrigar os clientes a sondar. Um registo pode também declarar um `safeValue` (valor seguro): escrever exatamente esse valor é aceite em qualquer estado da célula, mantendo-se as restantes regras. Não é uma função de segurança.

A identidade comum da família, desativada por predefinição: `GATEWAY_IDENTITY_KEY_FILE` indica um ficheiro com a chave de assinatura do HYDRA-UMC-SERVER (pelo menos 32 caracteres). Com ela ativada nada fica aberto: `GET /health`, `/status`, `/status/stream`, `/metrics` e `POST /command` exigem um token assinado do SERVER (um viewer lê, um operador ou administrador comanda), o gateway já não precisa de `GATEWAY_JWT_SECRET` e o que uma identidade pode executar é dado por `GATEWAY_IDENTITY_SCOPES` (por predefinição só as operações que a lista permitida já concede). A sonda do contentor (`dist/healthcheck.cjs`) assina um token próprio de curta duração.

## 🚀 Início rápido

Requer Node.js 20 ou superior com npm.

```bash
npm install
npm test
npm run build
# the gateway does not start without a secret (PowerShell: $env:GATEWAY_JWT_SECRET="<32+ random characters>")
export GATEWAY_JWT_SECRET="$(openssl rand -hex 32)"
npm start
```

## 🧪 Testes

323 testes automáticos correm com `npm test`. Não precisam de hardware nem de nada fora desta máquina.

A CI executa `HYDRA_UMC_CI=1 python tools/ci_validate.py`, que verifica o manifesto, os documentos, os oito README e as imagens.

## 🏗️ Compilação e publicação

### Requisitos
- [Node.js](https://nodejs.org/) (recomendada a v20 ou superior)
- npm

### Instalação
```bash
npm install
```

### Modo de desenvolvimento
Executa o servidor de agregação diretamente com `tsx` (sem empacotador):
- **Windows:** faça duplo clique em `dev.bat` ou execute `npm run dev`
- **Linux/Mac:** execute `./dev.sh` ou `npm run dev`

### Compilação de produção
Empacota o servidor num único ficheiro implantável com o esbuild:
- **Windows:** faça duplo clique em `build.bat` ou execute `npm run build`
- **Linux/Mac:** execute `./build.sh` ou `npm run build`

Depois inicie-o com:
```bash
npm start
```

O servidor escuta em `127.0.0.1:8000` - `GET /health` é uma verificação de vida rápida sem sondagem a jusante (para onde aponta o `service.health_path` do `hydra-umc.project.json`), enquanto `GET /status` é o diagnóstico profundo real que reporta a versão do próprio Gateway mais o nome/protocolo/endpoint/acessibilidade de cada ponte filha que fronteia.

Exemplo real - um comando permitido contra um filho que não está a correr, uma operação não autorizada e um pedido malformado:

```bash
# POST /command needs a token signed with GATEWAY_JWT_SECRET; this one lasts one hour
TOKEN=$(node -e 'const c=require("crypto"),b=o=>Buffer.from(JSON.stringify(o)).toString("base64url"),h=b({alg:"HS256",typ:"JWT"})+"."+b({sub:"demo",scope:"opc-ua:read opc-ua:write",exp:Math.floor(Date.now()/1000)+3600});console.log(h+"."+c.createHmac("sha256",process.env.GATEWAY_JWT_SECRET).update(h).digest("base64url"))')

curl -X POST http://localhost:8000/command -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"protocol":"OPC-UA","operation":"read","target":"ns=2;s=Line1.Status"}'
# 502 {"status":"downstream_unreachable","reason":"TCP connect to opcua-server:4840 timed out after 2000ms"}

curl -X POST http://localhost:8000/command -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" \
  -d '{"protocol":"OPC-UA","operation":"write","target":"ns=2;s=Line1.SetPoint"}'
# 403 {"status":"rejected_unauthorized","reason":"operation \"write\" is not allowlisted for OPC-UA"}

curl -X POST http://localhost:8000/command -H "Authorization: Bearer $TOKEN" -H "Content-Type: application/json" -d '{"protocol":"OPC-UA"}'
# 400 {"error":"protocol, operation and target are required strings"}
```

### Versionamento
`npm run build` apenas empacota o servidor e nunca altera a versão; `python tools/hydra_project_tool.py bump` sobe-a.

## 📂 Estrutura do repositório

<p align="center">
  <img src="images/repository-structure.svg" alt="Repository structure of HYDRA-UMC-GATEWAY-INDUSTRIAL" width="100%">
</p>

<details>
<summary>Versão em texto da árvore</summary>

```text
HYDRA-UMC-GATEWAY-INDUSTRIAL/
├── src/                       código-fonte
│   ├── probes.ts              Verificações reais de acessibilidade TCP/HTTP contra cada filho
│   ├── command.ts             CommandDispatcher real: lista de permissões + contrapressão + tempo-limite
│   ├── writeGate.ts           Porta de escrita para um controlador
│   ├── writeAuditStore.ts     Cadeia de auditoria em disco
│   ├── version.ts             Versão real do pacote em execução, lida de package.json
│   ├── server.ts              Aplicação Express: GET /status, POST /command
│   ├── audit.ts               Registo de auditoria imutável de cada POST /command (quem pediu o quê e o que aconteceu)
│   ├── auth.ts                Autenticação de quem chama cada comando
│   ├── rateLimit.ts           Limitação de taxa de POST /command
│   ├── targets.ts             O formato que o destino de um comando deve ter conforme o seu protocolo (NodeId do OPC UA, caminho do MTConnect, tópico MQTT)
│   ├── tls.ts                 Configuração de TLS e de TLS mútuo
│   └── metrics.ts             Métricas do Prometheus (GET /metrics só existe com GATEWAY_METRICS=1)
├── tests/                     Suite vitest real (sondas, sondas de protocolo, servidor, comandos, autenticação, auditoria, limite de ritmo, TLS, opções)
├── docs/                      Documentação e referência de mapeamento
├── images/                    Banner e capturas do README
├── scripts/                   Scripts utilitários (bump-version.mjs)
├── tools/                     ferramentas do projeto e verificações da CI
├── .github/                   fluxo de CI e modelos de problemas
├── bump_manifest_version.py   Sincroniza a versão de hydra-umc.project.json com a do package.json (--sync)
├── .env.example               Modelo de variáveis de ambiente
├── Dockerfile                 A imagem de contentor deste próprio serviço
├── docker-compose.yml         Levanta este Gateway e os seus 3 filhos em conjunto
├── CHANGELOG.md               o que mudou em cada versão
├── build-test.sh              verificação de compilação sem alterações
├── build.sh                   compila e verifica; nunca muda a versão
├── dev.sh                     modo de desenvolvimento
├── hydra-umc.project.json     manifesto: versão, maturidade, família
├── package.json               metadados e scripts do pacote
└── test.sh                    executa os testes
```

</details>

## 🗺️ Roteiro e limites conhecidos

**Limites conhecidos hoje**

* **Fase 1:** Implementação de OPC-UA Pub/Sub para troca de dados de alta velocidade e ponte com protocolos legados.
* **Fase 2:** Cluster de brokers MQTT para gestão massiva de dispositivos IoT e elevada concorrência.
* **Fase 3:** Suporte do adaptador MTConnect para integração de máquinas CNC e PLC de vários fabricantes.
* **Fase 4 (ideia):** O suporte de Profinet e a conformidade com a ISO-27001 são apenas ideias e não há nada implementado; se alguma vez forem feitos, viveriam num projeto à parte ainda por definir.

## 🌍 Idiomas

Este README e os documentos do repositório existem em oito idiomas: inglês, espanhol, alemão, francês, italiano, japonês, chinês e português (Portugal). São escritos em conjunto e a CI verifica que os oito ficheiros têm as mesmas secções e as mesmas ligações. Este repositório não tem ecrã nem catálogo de mensagens próprios, por isso não há textos de interface para traduzir.

## 🔗 Projetos relacionados

Este projeto faz parte do ecossistema de robótica HYDRA-UMC do mesmo autor (JuanenRac / Electro Hobby 3D). Vale a pena conhecê-los, porque um pedido pode ser, na verdade, sobre um destes e não sobre este repositório.

**Projetos filhos** — cada um é um adaptador de protocolo por onde este gateway encaminha
- **[HYDRA-UMC-OPCUA-SERVER](https://github.com/JuanenRac/HYDRA-UMC-OPCUA-SERVER)** — espaço de endereços OPC-UA real, verificado com uma sessão de cliente real do protocolo binário.
- **[HYDRA-UMC-MQTT-BROKER](https://github.com/JuanenRac/HYDRA-UMC-MQTT-BROKER)** — broker MQTT real com autenticação opcional por cliente e ACL de tópicos.
- **[HYDRA-UMC-MTCONNECT-ADAPTER](https://github.com/JuanenRac/HYDRA-UMC-MTCONNECT-ADAPTER)** — endpoints XML MTConnect `/probe` e `/current` reais com saída em modo degradado.

**Diretamente relacionados**
- **[HYDRA-UMC-SERVER](https://github.com/JuanenRac/HYDRA-UMC-SERVER)** — o back-end headless real (REST/WebSocket) com que todos os clientes de controlo realmente comunicam; a origem do estado que este gateway expõe.

**Também fazem parte do ecossistema**

*Hardware e plataforma centrais*
- **[HYDRA-UMC](https://github.com/JuanenRac/HYDRA-UMC)** — o desenho da placa-mãe do braço robótico: anfitrião NVIDIA Jetson Orin NX + STM32H757 de dois núcleos (a CM5 fica como banco piloto), pensado para orquestrar até 8 braços de ferramenta por CAN-OTA/SPI-OTA (firmware numa fase inicial; ainda sem placa montada).
- **[HYDRA-UMC-OS](https://github.com/JuanenRac/HYDRA-UMC-OS)** — camada de produto reproduzível do Raspberry Pi OS para o CM5: agente só de leitura, configuração/perfis validados, aprovisionamento Wi-Fi de primeiro contacto.
- **[HYDRA-UMC-SDK](https://github.com/JuanenRac/HYDRA-UMC-SDK)** — o contrato JSON-Schema partilhado e a fronteira de software de controlo de trabalhos contra a qual cada bridge valida os seus comandos (não é uma função de segurança certificada).
- **[HYDRA-UMC-CONNECTOR-HUB](https://github.com/JuanenRac/HYDRA-UMC-CONNECTOR-HUB)** — registo declarativo de manifestos de adaptador e validador para conectores de máquinas externas; estende a ideia de contrato do SDK a máquinas externas sem substituir os projetos de gateway industrial.

*Backend central e clientes*
- **[HYDRA-UMC-STUDIO](https://github.com/JuanenRac/HYDRA-UMC-STUDIO)** — painel web de controlo com visualização 3D em tempo real de vários robôs.
- **[HYDRA-UMC-SUITE](https://github.com/JuanenRac/HYDRA-UMC-SUITE)** — centro de comando de enxame para desktop (PySide6) para vários servidores em simultâneo.
- **[HYDRA-UMC-ANDROID-CONTROL](https://github.com/JuanenRac/HYDRA-UMC-ANDROID-CONTROL)** — aplicação Android nativa de controlo, com início de sessão biométrico e um companheiro Wear OS emparelhado.
- **[HYDRA-UMC-IOS-CONTROL](https://github.com/JuanenRac/HYDRA-UMC-IOS-CONTROL)** — aplicação de controlo para iOS/iPadOS (SwiftUI) com sincronização WebSocket em tempo real.
- **[HYDRA-UMC-DSI](https://github.com/JuanenRac/HYDRA-UMC-DSI)** — interface tátil nativa para o ecrã tátil DSI de 7" integrado, executada no próprio CM5.
- **[HYDRA-UMC-EDITOR-URDF](https://github.com/JuanenRac/HYDRA-UMC-EDITOR-URDF)** — criador/editor gráfico de URDF para desktop que envia os modelos concluídos para o catálogo do STUDIO.
- **[HYDRA-UMC-EDITOR-STL](https://github.com/JuanenRac/HYDRA-UMC-EDITOR-STL)** — editor de modelos STL para desktop que transforma/substitui/remove/adiciona peças reais no mesmo catálogo de modelos que o HYDRA-UMC-EDITOR-URDF também edita.
- **[HYDRA-UMC-BRIDGE-AMR](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-AMR)** — fronteira de coordenação para frotas AGV/AMR através de um publicador MQTT VDA 5050 (testado apenas contra uma frota emulada).
- **[HYDRA-UMC-BRIDGE-CNC](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-CNC)** — coordenador de células CNC de alto nível com acesso ao estado GRBL e aos bytes de controlo (testado apenas contra um emulador).
- **[HYDRA-UMC-BRIDGE-DROIDS](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-DROIDS)** — fronteira de coordenação para droides com patas/humanoides, com um emissor de comandos para o Boston Dynamics Spot (testado apenas contra um emulador).
- **[HYDRA-UMC-BRIDGE-LASER](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-LASER)** — coordenador de células laser que lê 3 sinais GPIO (chave, caixa e interlock) (testado apenas contra um chip simulado; não pode armar nem disparar um laser).
- **[HYDRA-UMC-BRIDGE-OPENPNP](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-OPENPNP)** — coordenador seguro de fluxo de placa de alto nível para pick-and-place com OpenPnP.
- **[HYDRA-UMC-BRIDGE-PRINTER3D](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-PRINTER3D)** — fronteira de coordenação segura para impressoras 3D Moonraker/Klipper, com comandos de trabalho reais protegidos por portas.
- **[HYDRA-UMC-BRIDGE-ROS2](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-ROS2)** — coordenador com um transporte ROS 2 baseado em rclpy importado sob demanda (ainda não executado contra uma instalação ROS 2).
- **[HYDRA-UMC-BRIDGE-UAV](https://github.com/JuanenRac/HYDRA-UMC-BRIDGE-UAV)** — fronteira de coordenação para UAV com câmara, com um emissor de comandos MAVLink (testado apenas contra um emulador).

*Plataforma de ferramentas URTC*
- **[URTC](https://github.com/JuanenRac/URTC)** — firmware da placa física Universal Robot Tool Controller, mais de 25 perfis de ferramenta por barramento CAN.
- **[URTC-FLASHER](https://github.com/JuanenRac/URTC-FLASHER)** — ferramenta gráfica de gravação para desktop das placas URTC, por CAN-OTA e também SWD/JTAG de chip completo.
- **[URTC-TESTER](https://github.com/JuanenRac/URTC-TESTER)** — ferramenta de diagnóstico CAN em tempo real para desktop das placas URTC, com um painel por perfil de ferramenta.
- **[URTC-WEB-STUDIO](https://github.com/JuanenRac/URTC-WEB-STUDIO)** — alternativa no navegador ao URTC-TESTER através da Web Serial API, sem instalação local.
- **[URTC-GATEWAY](https://github.com/JuanenRac/URTC-GATEWAY)** — gateway à frente do barramento CAN do URTC: lista de identificadores permitidos, limite de taxa e chave de sessão; software testado num computador, ainda não num barramento real.

*Nó de IA de visão (Hailo-8)*
- **[HYDRA-UMC-VISION-NODE](https://github.com/JuanenRac/HYDRA-UMC-VISION-NODE)** — centro de integração do pipeline de visão Hailo-8, com uma verificação real de prontidão de hardware por fase.
- **[HYDRA-UMC-DETECTION-HEF](https://github.com/JuanenRac/HYDRA-UMC-DETECTION-HEF)** — registo real de modelos compilados com verificação segura de carga por arquitetura Hailo e soma de verificação.
- **[HYDRA-UMC-VISION-STREAMER](https://github.com/JuanenRac/HYDRA-UMC-VISION-STREAMER)** — pipeline GStreamer real e gerador de configuração MediaMTX com uma fronteira de integração HailoRT real.
- **[HYDRA-UMC-VISUAL-SERVOING-API](https://github.com/JuanenRac/HYDRA-UMC-VISUAL-SERVOING-API)** — lei de correção de servovisão baseada em posição com autorização condicionada ao estado da zona; ainda sem estimativa de pose por câmara.
- **[HYDRA-UMC-SAFETY-ZONES](https://github.com/JuanenRac/HYDRA-UMC-SAFETY-ZONES)** — lógica v0 de violação de zonas, atualidade da calibração e pedido de E-STOP que lê as posições dos objetos de um ficheiro; nenhum detetor a alimenta e ainda não há E-STOP físico ligado.

*Nó de IA cognitiva (Hailo-10)*
- **[HYDRA-UMC-COGNITIVE-NODE](https://github.com/JuanenRac/HYDRA-UMC-COGNITIVE-NODE)** — centro de integração do pipeline cognitivo do Hailo-10 (orquestração de LLM/VLA/voz).
- **[HYDRA-UMC-VLA-ENGINE](https://github.com/JuanenRac/HYDRA-UMC-VLA-ENGINE)** — codificação/descodificação real de tokens de ação e geração de trajetórias para um modelo Visão-Linguagem-Ação.
- **[HYDRA-UMC-VOICE-UI](https://github.com/JuanenRac/HYDRA-UMC-VOICE-UI)** — front-end de voz real (VAD + analisador de intenções) com um relé para o relógio limitado e protegido por confirmação.
- **[HYDRA-UMC-SEMANTIC-PLANNER](https://github.com/JuanenRac/HYDRA-UMC-SEMANTIC-PLANNER)** — decomposição real de tarefas baseada em regras e recuperação semântica de erros sobre os códigos de erro do MCU.
- **[HYDRA-UMC-DOCS-QA](https://github.com/JuanenRac/HYDRA-UMC-DOCS-QA)** — pesquisa real de documentos TF-IDF só com a biblioteca padrão sobre a documentação Markdown deste ecossistema.
- **[HYDRA-UMC-LOCAL-TECHNICIAN](https://github.com/JuanenRac/HYDRA-UMC-LOCAL-TECHNICIAN)** — técnico de manutenção de IA local, protegido por políticas, para o próprio ecossistema: observa, diagnostica e propõe correções; os dois níveis de maior risco não estão implementados de propósito.

*Orquestração e enxame*
- **[HYDRA-UMC-ORCHESTRATOR](https://github.com/JuanenRac/HYDRA-UMC-ORCHESTRATOR)** — centro de integração com um contrato real de relatório de saúde gRPC/Protobuf e uma máquina de estados de missões.
- **[HYDRA-UMC-JOB-DISPATCHER](https://github.com/JuanenRac/HYDRA-UMC-JOB-DISPATCHER)** — fila real de trabalhos por prioridade com deduplicação, sobre uma API HTTP real.
- **[HYDRA-UMC-NODE-HEALING](https://github.com/JuanenRac/HYDRA-UMC-NODE-HEALING)** — vigilante real de saúde da frota por gRPC com repetição/recuo e deteção de identidade incoerente.
- **[HYDRA-UMC-PATH-PLANNER-3D](https://github.com/JuanenRac/HYDRA-UMC-PATH-PLANNER-3D)** — planeador real de trajetórias 3D baseado em RRT com validação real de colisões com obstáculos e espaço de trabalho.
- **[HYDRA-UMC-SWARM-SYNC](https://github.com/JuanenRac/HYDRA-UMC-SWARM-SYNC)** — sincronização real de estado CRDT LWW-Element-Map, testada por propriedades para a convergência de várias células.

*Gémeo digital e simulação*
- **[HYDRA-UMC-TWIN](https://github.com/JuanenRac/HYDRA-UMC-TWIN)** — centro de integração do motor de gémeo digital, com um contrato real de sincronização de compatibilidade de versões.
- **[HYDRA-UMC-HIL-BRIDGE](https://github.com/JuanenRac/HYDRA-UMC-HIL-BRIDGE)** — encaminhador hardware-in-the-loop com um interlock de software de colisão entre a simulação e o hardware real (testado sem hardware real).
- **[HYDRA-UMC-PHYSICS-REPLICA](https://github.com/JuanenRac/HYDRA-UMC-PHYSICS-REPLICA)** — cinemática direta real e validação de limites de juntas sobre um subconjunto real de URDF.
- **[HYDRA-UMC-SYNTHETIC-DATA-GEN](https://github.com/JuanenRac/HYDRA-UMC-SYNTHETIC-DATA-GEN)** — gerador procedural real de cenas 2D com exportação de anotações YOLO/COCO.

*Dados e análise*
- **[HYDRA-UMC-DATALAKE](https://github.com/JuanenRac/HYDRA-UMC-DATALAKE)** — armazém real de séries temporais sobre sqlite3 com uma API HTTP real de ingestão/consulta.
- **[HYDRA-UMC-ANOMALY-DETECTOR](https://github.com/JuanenRac/HYDRA-UMC-ANOMALY-DETECTOR)** — detetor real de anomalias por FFT e linha de base estatística, com monitorização de deriva.
- **[HYDRA-UMC-PRODUCTION-REPORTS](https://github.com/JuanenRac/HYDRA-UMC-PRODUCTION-REPORTS)** — cálculo real de OEE/disponibilidade sobre o histórico do DATALAKE, com exportação CSV reprodutível.
- **[HYDRA-UMC-TELEMETRY-COLLECTOR](https://github.com/JuanenRac/HYDRA-UMC-TELEMETRY-COLLECTOR)** — pipeline real de ingestão CAN/WebSocket para o DATALAKE, com deduplicação por sequência.

*Ferramentas complementares e operações do ecossistema*
- **[HYDRA-UMC-DASHBOARD-AI](https://github.com/JuanenRac/HYDRA-UMC-DASHBOARD-AI)** — painéis de Resumos Inteligentes e Realce de Anomalias sobre o DATALAKE/ANOMALY-DETECTOR, com um recurso estatístico honesto.
- **[HYDRA-UMC-TOOL-CLI](https://github.com/JuanenRac/HYDRA-UMC-TOOL-CLI)** — CLI da frota com um contrato de códigos de saída real e estável, um cliente vivo genuíno da API do HYDRA-UMC-SERVER.
- **[HYDRA-UMC-WATCH](https://github.com/JuanenRac/HYDRA-UMC-WATCH)** — aplicação companheira WearOS com padrões de alerta tátil e um relé de voz para o telemóvel emparelhado (ainda não executada num relógio físico).
- **[URTC-SMART-RACK](https://github.com/JuanenRac/URTC-SMART-RACK)** — firmware de um rack de montagem de placas com descodificação real do ID da ferramenta e lógica de pré-aquecimento Smart Idle.
- **[URTC-VISION-TOOL](https://github.com/JuanenRac/URTC-VISION-TOOL)** — firmware mais um companheiro de visão em Python real para uma cabeça de ferramenta de inspeção térmica/RGB.
- **[HYDRA-UMC-UPDATER](https://github.com/JuanenRac/HYDRA-UMC-UPDATER)** — ferramenta administrativa de desktop que descobre, clona e atualiza todos os repositórios deste ecossistema.
- **[HYDRA-UMC-OS-REBUILDER](https://github.com/JuanenRac/HYDRA-UMC-OS-REBUILDER)** — ferramenta de desktop para Windows/Linux que constrói uma imagem do CM5 pronta a gravar com as versões mais recentes do ecossistema, com configuração de primeiro arranque de Wi-Fi/utilizador/SSH ao estilo do Raspberry Pi Imager.
- **[HYDRA-UMC-OPS-AGENT](https://github.com/JuanenRac/HYDRA-UMC-OPS-AGENT)** — coordenador de incidentes de manutenção: um papel de borda de poucos privilégios recolhe um inventário/estado higienizado, um papel de plano de controlo mostra-o só de leitura e pede a um fornecedor de IA que sugira um diagnóstico; nunca aplica um patch nem implanta nada.
- **[HYDRA-UMC-DEV-SERVER](https://github.com/JuanenRac/HYDRA-UMC-DEV-SERVER)** — anfitrião de desenvolvimento reproduzível (Raspberry Pi 5 / CM5) que guarda o código-fonte do ecossistema e executa tarefas limitadas de compilação/teste numa fila durável; um papel de desenvolvimento dedicado, explicitamente não um CM5 operacional.

## 📚 Documentação

Onde ler mais:

* **[docs/API.md](docs/API.md)** — a referência real da API HTTP: a sonda de vida rápida `GET /health`, cada campo de resposta de `GET /status`, a fronteira `403`/`429`/`501`/`504`/`502` de `POST /command` e cada variável de ambiente de configuração, documentadas diretamente a partir de `src/server.ts`/`src/probes.ts`.
* [Base de segurança do ecossistema](https://github.com/JuanenRac/HYDRA-UMC-DOCS/blob/main/docs/SECURITY_BASELINE.md)
* [Modelo de ameaças do ecossistema](https://github.com/JuanenRac/HYDRA-UMC-DOCS/blob/main/docs/THREAT_MODEL.md)
* [Registo de alterações deste repositório](CHANGELOG.md)
* [Licença deste repositório](LICENSE.md)

## 🤝 Contribuir e comunidade

* Antes de um pull request execute `HYDRA_UMC_CI=1 py -3 tools/ci_validate.py` (ou `HYDRA_UMC_CI=1 python3 tools/ci_validate.py`): tem de imprimir `CI_VALIDATION=PASS`. Não execute `build.sh` nem `build.bat` para esta verificação; compilar não é verificar.
* Os oito README são escritos a partir de uma única fonte em HYDRA-UMC-DOCS; não os edite à mão. Altere a fonte e escreva-os de novo com `tools/make_readmes.py`.
* Não afirme num README o que não foi executado: diga «simulado» ou «não testado em hardware» quando for a verdade.
* Consulte [CONTRIBUTING.md](CONTRIBUTING.md), o [código de conduta](CODE_OF_CONDUCT.md), [SECURITY.md](SECURITY.md) e [SUPPORT.md](SUPPORT.md).

## 👤 AUTOR

**JuanenRac (Electro Hobby 3D)** · electrohobby3d@gmail.com

## 📜 LICENÇA

GPL-3.0-or-later - [LICENSE](LICENSE).

# Pesquisa: iPhone e macOS virtuais no Linux/WSL

Dá para ter, rodando localmente no Linux ou no WSL2, um iPhone virtual que instale o build
do seu app, ou um macOS virtual que rode o Simulator do Xcode? Esta página é o resultado da
pesquisa da [issue #3](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/3):
análise jurídica, estado de cada projeto, matriz de viabilidade e a decisão.

!!! abstract "Resumo"
    **Decisão: descartar.** O SDK não vai entregar, empacotar nem documentar receita de
    iPhone virtual ou macOS virtual fora de hardware Apple. O caminho recomendado continua
    sendo [iOS sem Mac](ios-without-mac.md) (build de simulador no EAS + Appetize.io) ou
    um Mac alugado na nuvem. A seção [O que mudaria a decisão](#o-que-mudaria-a-decisao)
    lista os gatilhos para reabrir o assunto.

!!! danger "Isto não é parecer de advogado"
    A análise jurídica abaixo foi feita lendo as licenças da Apple, as leis e as decisões
    judiciais citadas. Ela serve para orientar a decisão técnica do projeto, **não** é
    aconselhamento jurídico. Antes de qualquer uso comercial ou de distribuir ferramenta
    nessa área, consulte um advogado de propriedade intelectual.

Pesquisa feita em dezembro de 2026, sem baixar IPSW, imagem de macOS ou rodar emulador
(pesquisa de mesa). Por isso não há prova de conceito; a seção
[Prova de conceito](#prova-de-conceito) explica o motivo.

## As duas perguntas

1. **Aparelho iOS virtual**: emular um iPhone (CPU ARM64 + iOS) no PC x86 e instalar nele o
   `.app`/`.ipa` do app.
2. **macOS virtual**: rodar macOS numa VM no Linux e, dentro dele, o Xcode com o Simulator.

## Análise jurídica

### O que dizem as licenças da Apple

| Licença | Cláusula relevante | Efeito para nós |
| --- | --- | --- |
| [macOS Sequoia SLA](https://www.apple.com/legal/sla/docs/macOSSequoia.pdf), seção 2B(iii) (o texto do [macOS Tahoe](https://www.apple.com/legal/sla/docs/macOSTahoe.pdf) segue o mesmo modelo) | Até duas cópias adicionais "within virtual operating system environments on each **Apple-branded computer** you own or control", para desenvolvimento, teste, macOS Server ou uso pessoal. A mesma seção proíbe usar o macOS para rodar iOS em VM no Mac fora do que ela permite. | Virtualizar macOS **só é licenciado em hardware Apple**. OSX-KVM e Docker-OSX num PC comum estão fora da licença, para qualquer finalidade. |
| [Xcode and Apple SDKs Agreement](https://www.apple.com/legal/sla/docs/xcode.pdf), seção 2.7 | Proíbe "install, use or run the Apple Software ... on any non-Apple-branded computer or device, **or to enable others to do so**", e proíbe engenharia reversa, salvo onde a lei aplicável não permitir a restrição. | Rodar Xcode/Simulator fora de Mac viola a licença. O trecho "enable others" atinge diretamente quem **distribui ferramenta ou receita** para isso. |
| [iOS e iPadOS 26 SLA](https://www.apple.com/legal/sla/docs/iOS26_iPadOS26.pdf), seção 2 | Licença para usar o software "on a single **Apple-branded Device**"; proíbe descompilar, fazer engenharia reversa, decifrar ou modificar, com a mesma ressalva de lei aplicável. | Rodar iOS num emulador num PC e aplicar patches no firmware (necessários em todos os projetos abertos) contraria a licença. |
| [macOS SLA](https://www.apple.com/legal/sla/docs/macOSSequoia.pdf), seção 3 | Permite alugar macOS **em hardware Apple** para "Permitted Developer Services" (CI, build, teste), com período mínimo de 24 horas consecutivas e uso exclusivo do locatário. | É a base legal dos Macs na nuvem (AWS EC2 Mac, MacStadium etc.): o caminho licenciado para quem não tem Mac. |

Violar uma licença é, antes de tudo, **quebra de contrato** (responsabilidade civil). Vira
questão de direito autoral quando há reprodução ou uso fora do licenciado, e aí entram as
leis abaixo.

### Estados Unidos: DMCA §1201 e o caso Corellium

- **[17 U.S.C. §1201](https://www.law.cornell.edu/uscode/text/17/1201)** proíbe contornar
  medidas técnicas de proteção (§1201(a)(1)) e, separadamente, **traficar** ferramentas de
  contorno (§1201(a)(2) e (b)). A lei tem exceções próprias para engenharia reversa com fim
  de interoperabilidade (§1201(f)) e para teste de segurança (§1201(j)).
- **Exceções do Copyright Office (2024)**: a
  [nona revisão trienal](https://www.copyright.gov/1201/2024/index.html)
  ([regra final, 89 FR 85437](https://www.govinfo.gov/content/pkg/FR-2024-10-28/pdf/2024-24563.pdf))
  renovou a exceção de *jailbreak* de smartphones (para interoperar com apps obtidos
  legalmente) e a de **pesquisa de segurança de boa-fé**. Elas valem por três anos (até
  outubro de 2027) e cobrem só o **ato** de contornar, nunca o tráfico de ferramentas: a
  própria §1201 limita as exceções administrativas à proibição da §1201(a)(1).
- **[Apple v. Corellium](https://media.ca11.uscourts.gov/opinions/unpub/files/202112835.pdf)**:
  a Apple processou a Corellium em 2019 por vender iPhones virtuais. Em 2020 o tribunal de
  primeira instância considerou o produto *fair use*; em maio de 2023 o 11º Circuito
  confirmou o *fair use* na alegação de direito autoral sobre o iOS, por ser uma ferramenta
  **transformativa de pesquisa de segurança**, mas devolveu para nova análise a alegação de
  violação da §1201 ([resumo do Copyright Office](https://www.copyright.gov/fair-use/summaries/Apple-Inc-v-Corellium-LLC-21-12835-11th-Cir-2023.pdf),
  [EFF](https://www.eff.org/deeplinks/2023/05/federal-appeals-court-gets-it-fair-use-protects-security-research-tools)).
  Em dezembro de 2023 as partes fizeram um
  [acordo confidencial](https://www.theregister.com/software/2023/12/18/apple-corellium-settle-ios-virtualization-case/1152994).
  Consequências: (1) a decisão não cria precedente vinculante (é *unpublished*); (2) o
  argumento vencedor foi **pesquisa de segurança**, não "testar meu app"; (3) a questão da
  §1201 nunca foi decidida no mérito; (4) foram quatro anos de litígio contra uma empresa
  com caixa para se defender.

### Brasil: Lei 9.609/98 e Lei 9.610/98

- **[Lei 9.609/98](https://www.planalto.gov.br/ccivil_03/leis/l9609.htm)** (Lei do Software):
    - Art. 9º: "O uso de programa de computador no País será objeto de contrato de licença."
      Ou seja, a licença da Apple é o que define o uso permitido aqui também.
    - Art. 6º lista o que **não** ofende o titular: cópia de salvaguarda, citação didática,
      semelhança funcional e, no inciso IV, "a integração de um programa ... a um sistema
      aplicativo ou operacional, tecnicamente indispensável às necessidades do usuário,
      desde que para o uso exclusivo de quem a promoveu". Não existe exceção ampla de
      engenharia reversa nem de pesquisa de segurança; o inciso IV é estreito e
      **pessoal** (não cobre distribuir a integração).
    - Art. 12: violar direito de autor de programa é **crime**, com detenção de seis meses
      a dois anos ou multa; se for reprodução "para fins de comércio", reclusão de um a
      quatro anos e multa (§1º), e o §2º alcança quem vende ou distribui cópia produzida
      com violação.
- **[Lei 9.610/98](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm)** (Direitos
  Autorais): o art. 7º, §1º, manda aplicar a ela o que couber a programas de computador, e
  o art. 107 responsabiliza **civilmente** (perdas e danos) quem altera, suprime ou
  inutiliza dispositivos técnicos que restringem a cópia de obras protegidas. É o
  equivalente, só na esfera civil, ao anticontorno do DMCA.

### Pesquisa pessoal × distribuir ferramenta × uso comercial

| Cenário | Risco | Por quê |
| --- | --- | --- |
| **Pesquisa pessoal**, sem distribuir nada, usando firmware baixado da Apple | Baixo a médio | Viola a licença (contrato), mas o titular raramente age contra uso privado. Nos EUA a exceção de pesquisa de segurança ajuda se o propósito for mesmo segurança; "testar meu app" não é pesquisa de segurança. No Brasil não há exceção equivalente. |
| **Distribuir ferramenta ou receita** (o SDK publicar um script, imagem ou passo a passo) | Alto | É o "enable others" da licença do Xcode e o tráfico da §1201(a)(2). No Brasil, publicar o meio e o passo a passo coloca o projeto como partícipe da violação. Um pacote MIT no npm não tem como restringir o uso a pesquisa. |
| **Uso comercial** (testar app de cliente, oferecer como serviço) | Alto | A licença do macOS proíbe expressamente uso como *service bureau* fora da seção 3 (que exige hardware Apple). No Brasil, o art. 12 §1º da Lei 9.609 agrava a pena quando há fim de comércio. |

### Firmware: o usuário baixar o próprio IPSW resolve?

Resolve **só a redistribuição**. Projetos sérios (como o vphone-windows, abaixo) não
redistribuem nada: o script baixa o firmware dos servidores da Apple na máquina do usuário.
Isso tira do projeto o problema de copiar e distribuir binários da Apple (art. 12 §2º da
Lei 9.609; reprodução no direito americano). Mas **não** torna o uso licenciado: o IPSW e o
Xcode continuam regidos por licenças que exigem hardware Apple, e todos os emuladores
aplicam patches no firmware para ele aceitar o hardware virtual, o que esbarra na proibição
de modificar e na proteção anticontorno.

## Estado de cada abordagem

### Aparelho iOS virtual

- **[alephsecurity/xnu-qemu-arm64](https://github.com/alephsecurity/xnu-qemu-arm64)**:
  prova de conceito de 2019 que sobe o kernel do iOS 12 no QEMU até um shell; sem interface
  gráfica. Valor histórico apenas.
- **[TrungNguyen1909/qemu-t8030](https://github.com/TrungNguyen1909/qemu-t8030)**: emula um
  iPhone 11 com **iOS 14.0 beta 5** ([guia da wiki do NixOS](https://wiki.nixos.org/wiki/IOS_Emulation)).
  O repositório foi **arquivado em abril de 2023**. Pelos relatos da
  [eShard](https://www.eshard.com/blog/emulating-ios-14-with-qemu-part2), o SpringBoard
  sobe, mas o toque precisou de contorno (o `backboardd` recusava a entrada do VNC) e
  abrir Ajustes derrubava o SpringBoard; instalar app exige firmware com AMFI/assinatura
  desligados. iOS 14 também não roda o React Native atual, que exige iOS 15.1 ou superior.
- **Corellium** ([cellebrite.com](https://cellebrite.com/en/products/corellium/trial/)):
  iPhones virtuais comerciais, hoje parte da Cellebrite, voltados a pesquisa de segurança e
  testes. Roda em servidores ARM, cobra por hora de dispositivo/núcleo e não roda local no
  WSL. Prova que é tecnicamente possível, e é o caso jurídico de referência.
- **vphone-cli → vphone-linux → vphone-windows** (a novidade de 2026):
    - [vphone-cli](https://github.com/Lakr233/vphone-cli) roda um **iOS 27** completo como
      VM em **Mac com Apple Silicon**, aproveitando a máquina virtual de pesquisa de iPhone
      que a Apple distribui no
      [Virtual Research Environment do Private Cloud Compute](https://security.apple.com/blog/pcc-security-research/).
      A Apple não suporta oficialmente esse uso do firmware
      ([InfoQ, set/2026](https://www.infoq.com/news/2026/09/ios-27-virtualization/)).
    - O vphone-linux portou a pilha para Linux com QEMU + tradução de Metal para Vulkan, e o
      [atomsprout/vphone-windows](https://github.com/atomsprout/vphone-windows) (v0.5.50, de
      17/12/2026, "early proof of feasibility") roda o iPhone virtual numa janela do
      Windows x64. Ele baixa cerca de 13,5 GB de firmware da Apple, precisa do **WSL2 para
      criar a imagem** (horas de processo, ~150 GiB livres), de GPU Vulkan (testado só em
      NVIDIA) e de 16 GB de RAM ou mais. Instala `.ipa` **sem criptografia FairPlay**; Apple
      ID, App Store e iMessage não funcionam; a câmera abre sem imagem; o menu de jailbreak
      instala gerenciador de pacotes. Na máquina do autor (i9-14900F, RTX 4080 Super) apps
      abrem em 3,5 a 5 s ([Notebookcheck](https://www.notebookcheck.net/Virtual-iPhone-Duo-runs-iOS-27-1-on-Windows-and-folds.1472618.0.html),
      [TechRadar](https://www.techradar.com/pro/open-source-project-lets-you-run-ios-on-windows-without-any-apple-hardware)).
    - É o primeiro projeto aberto que chega perto do item 1 da issue. Mas: o vphone-linux em
      si não teve README ou status verificável nesta pesquisa; tudo é versão 0.x testada
      numa única máquina; e o modelo jurídico é o mesmo (firmware da Apple fora de hardware
      Apple, com patches).

### macOS virtual + Simulator

- **[kholia/OSX-KVM](https://github.com/kholia/OSX-KVM) /
  [sickcodes/Docker-OSX](https://github.com/sickcodes/Docker-OSX)**: macOS x86 em QEMU/KVM.
  Funciona no WSL2 com `nestedVirtualization` (Windows 11), mas **sem aceleração de GPU**
  (item em aberto no TODO do Docker-OSX), o que deixa o Simulator lento. O fim é certo: o
  [macOS Tahoe 26 é o último com suporte a Intel](https://www.macrumors.com/2025/06/09/intel-macs-no-more-updates/)
  e o macOS 27 é só Apple Silicon; as próximas versões do Xcode vão exigir um macOS que
  não roda em VM x86. E está fora da licença (seção 2B(iii)) em qualquer cenário.
- **[Darling](https://github.com/darlinghq/darling)**: camada de compatibilidade estilo
  Wine. Muitas ferramentas de linha de comando funcionam; interface gráfica está "in active
  development" e o próprio README diz que o "Xcode itself doesn't run yet". Não há qualquer
  indicação de `simctl` ou Simulator funcionando: o Simulator depende de frameworks do
  macOS, do CoreSimulator e de virtualização do Hypervisor.framework que o Darling não
  implementa.
- **[UTM](https://mac.getutm.app/)**: virtualiza macOS só **em Mac com Apple Silicon**, via
  Virtualization.framework. Legal (seção 2B(iii)), mas não se aplica a Linux/WSL.

### React Native no aparelho virtual

Não testado (sem prova de conceito). O que dá para afirmar pela arquitetura:

- **Build certo**: um iPhone virtual roda o iOS de **aparelho** (arm64 `iphoneos`). O build
  de **simulador** do EAS (`"simulator": true`) não roda nele. Seria preciso um build de
  aparelho, que no EAS exige credenciais da Apple, ou um `.ipa` sem assinatura instalado num
  iOS com verificação de assinatura desligada (jailbreak), o que a issue deixa fora de
  escopo.
- **Hermes**: no iOS o Hermes já roda sem JIT (o iOS não permite JIT a apps de terceiros),
  então não há obstáculo funcional; o custo é a CPU emulada. No x86 não existe KVM para
  guest ARM64, então o QEMU usa **TCG** (tradução binária), tipicamente várias vezes mais
  lento que nativo. Os números do vphone-windows (3,5 a 5 s para abrir app num desktop de
  ponta) dão a ordem de grandeza.
- **Fabric e módulos nativos**: a Nova Arquitetura usa as mesmas APIs do UIKit que qualquer
  app, então não há razão para falhar além do desempenho. **Câmera não funciona** no
  vphone-windows (abre sem imagem), igual ao Simulator do Xcode. AsyncStorage e
  `expo-secure-store` dependem de sistema de arquivos e Keychain, que o iOS virtual tem,
  mas não foi verificado.

### WSL2: KVM aninhado e GPU

- A [documentação do `.wslconfig`](https://learn.microsoft.com/en-us/windows/wsl/wsl-config)
  traz `nestedVirtualization` (padrão `true`, só no Windows 11) e `gpuSupport` (padrão
  `true`). O [emulador Android pelo WSL2](../wsl-android-emulator.md) já mostra como checar
  o `/dev/kvm`.
- **KVM não ajuda no iPhone virtual**: KVM acelera guest com a **mesma** arquitetura do
  host. iOS é ARM64 e o PC é x86-64, então a emulação é TCG puro de qualquer forma. O KVM
  aninhado só serve para o caminho macOS x86 (OSX-KVM), que é justamente o caminho fora da
  licença e com prazo para acabar.
- **GPU**: a GPU no WSL2 é paravirtualizada via `/dev/dxg` (D3D12). Há relatos recentes de
  WSLg caindo para renderização por software (`llvmpipe`) em várias máquinas
  ([microsoft/wslg#1399](https://github.com/microsoft/wslg/issues/1399),
  [fórum NVIDIA](https://forums.developer.nvidia.com/t/wsl2-ubuntu-24-04-lts-nvidia-gpu-detected-but-wslg-not-working-opengl-llvmpipe/347383)).
  Por isso o vphone-windows usa o WSL2 só para **criar** a imagem e roda o iPhone virtual
  nativo no Windows, com Vulkan direto no driver.

## Matriz de viabilidade

| Abordagem | Risco jurídico | Maturidade técnica | Esforço | Roda no WSL2? |
| --- | --- | --- | --- | --- |
| EAS build de simulador + [Appetize.io](https://appetize.io) ([iOS sem Mac](ios-without-mac.md)) | **Nenhum** (macOS licenciado em hardware Apple, pelos provedores) | Produção | Baixo | Sim (tudo na nuvem, pelo navegador) |
| Mac alugado na nuvem (AWS EC2 Mac, MacStadium, Scaleway) | **Nenhum** (seção 3 do macOS SLA) | Produção | Baixo a médio, custo por hora (mínimo de 24 h no modelo da seção 3) | Sim (SSH/VNC a partir do WSL) |
| Corellium | Baixo para o usuário (serviço comercial que responde pelo modelo) | Produção, foco em segurança | Baixo, custo alto | Sim (na nuvem); não local |
| vphone-windows / vphone-linux | Alto (firmware da Apple fora de hardware Apple, com patches; distribuir receita = "enable others") | Experimental (v0.x, uma máquina de teste) | Alto (horas para criar imagem, GPU NVIDIA, build de aparelho) | Parcial: WSL2 só cria a imagem; roda no Windows |
| qemu-t8030 / xnu-qemu-arm64 | Alto | Abandonado (iOS 14 beta, arquivado em 2023) | Muito alto | Tecnicamente sim (TCG), na prática não |
| OSX-KVM / Docker-OSX + Xcode Simulator | Alto (viola 2B(iii) e o acordo do Xcode) | Funciona hoje, sem GPU; morre depois do macOS 26 | Médio | Sim, com KVM aninhado; sem aceleração gráfica |
| Darling + `simctl`/Simulator | Médio (licença do Xcode) | Não funciona (Xcode não roda) | Inviável | Não |

## Escopo

Mesmo que alguma abordagem ficasse madura, ela **não** entraria no pacote: pela regra de
dependências do projeto, o SDK é biblioteca de app (UI, adaptadores nativos) e um emulador
não é superfície do SDK. O máximo cabível seria uma receita na documentação, e é
exatamente a receita que o risco jurídico de "distribuir ferramenta" desaconselha.

## Prova de conceito

**Não há.** Uma prova de conceito exigiria baixar firmware do iOS ou imagem do macOS e
aplicar patches para rodá-los fora de hardware Apple, o que viola as licenças analisadas
acima. A pesquisa foi de mesa por decisão deliberada.

## Decisão

**Descartar** o aparelho iOS virtual e o macOS virtual como entrega do projeto, seja no
SDK, em ferramenta separada ou em receita na documentação.

Justificativa:

1. **Jurídico**: todo caminho local depende de rodar software da Apple fora de hardware
   Apple, contra cláusula expressa das três licenças, e documentar o passo a passo é
   justamente o cenário de maior risco ("enable others", tráfico na §1201, crime no art. 12
   da Lei 9.609 quando houver fim de comércio). O precedente Corellium protege **pesquisa de
   segurança**, não teste de app, e acabou em acordo.
2. **Técnico**: o único projeto vivo (vphone-windows) é 0.x, testado numa máquina, roda
   fora do WSL2, exige build de aparelho e não tem câmera. O caminho macOS x86 tem prazo de
   validade (macOS 26 é o último Intel).
3. **Custo-benefício**: o caminho em nuvem já resolve "ver o app rodando no iOS" sem Mac,
   iPhone ou Apple ID, com risco zero.

### O que mudaria a decisão

- A Apple licenciar uma VM de iOS para desenvolvimento fora de hardware Apple (hoje a VM de
  pesquisa do PCC só é distribuída para Macs com Apple Silicon e sem suporte oficial a esse
  uso).
- Uma decisão judicial publicada (vinculante) que estenda o *fair use* da Corellium a
  teste de compatibilidade de apps, ou uma exceção trienal da §1201 que cubra esse uso.
- Parecer de advogado de PI que conclua de forma diferente para o cenário brasileiro.
- No campo técnico, o vphone-linux/vphone-windows chegar a 1.0 com suporte estável a Linux
  e WSL2, **somado** a uma das mudanças jurídicas acima. Melhoria técnica sozinha não basta.

## Caminho recomendado hoje

1. **Ver o app no iOS, sem nada da Apple**: perfil `simulator` no `eas.json`, build no EAS
   e execução no Appetize.io, como em [iOS sem Mac](ios-without-mac.md).
2. **Depurar de verdade no Simulator** (inspetor, logs, `xcrun simctl`): alugar um Mac na
   nuvem por algumas horas ou dias e acessar por SSH/VNC a partir do WSL. Os provedores
   operam sob a seção 3 do macOS SLA.
3. **Testar módulo nativo que o Simulator não tem** (câmera, push, biometria real): só
   aparelho físico, com build assinado (Apple Developer Program) pelo EAS.

## Recap

- Virtualizar macOS só é licenciado em hardware Apple; Xcode e iOS idem, e a licença do
  Xcode proíbe também "enable others".
- Baixar o próprio firmware evita **redistribuir**, mas não torna o uso licenciado.
- O vphone-windows (dez/2026) é o primeiro iPhone virtual aberto com iOS 27 em PC x86, mas
  é experimental e juridicamente frágil; qemu-t8030 está arquivado; Darling não roda Xcode;
  OSX-KVM acaba depois do macOS 26.
- KVM aninhado do WSL2 não acelera iOS (ARM64 em x86 é sempre TCG).
- Decisão: **descartar**. Use EAS + Appetize ou um Mac na nuvem.

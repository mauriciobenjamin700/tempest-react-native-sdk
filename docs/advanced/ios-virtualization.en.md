# Research: virtual iPhone and macOS on Linux/WSL

Can we run, locally on Linux or WSL2, a virtual iPhone that installs your app's build, or a
virtual macOS that runs the Xcode Simulator? This page is the outcome of the research in
[issue #3](https://github.com/mauriciobenjamin700/tempest-react-native-sdk/issues/3):
legal analysis, the state of each project, a feasibility matrix and the decision.

!!! abstract "Summary"
    **Decision: discard.** The SDK will not ship, package or document a recipe for a
    virtual iPhone or a virtual macOS outside Apple hardware. The recommended path is still
    [iOS without a Mac](ios-without-mac.md) (EAS simulator build + Appetize.io) or a rented
    cloud Mac. The [What would change the decision](#what-would-change-the-decision)
    section lists the triggers for reopening the topic.

!!! danger "This is not legal advice from a lawyer"
    The legal analysis below comes from reading Apple's licenses and the laws and court
    decisions cited. It guides the project's technical decision and is **not** legal
    advice. Before any commercial use, or before distributing a tool in this area, talk to
    an intellectual property lawyer.

Research done in December 2026, without downloading an IPSW or macOS image and without
running any emulator (desk research). That is why there is no proof of concept; the
[Proof of concept](#proof-of-concept) section explains why.

## The two questions

1. **Virtual iOS device**: emulate an iPhone (ARM64 CPU + iOS) on an x86 PC and install the
   app's `.app`/`.ipa` on it.
2. **Virtual macOS**: run macOS in a VM on Linux and, inside it, Xcode with the Simulator.

## Legal analysis

### What Apple's licenses say

| License | Relevant clause | Effect for us |
| --- | --- | --- |
| [macOS Sequoia SLA](https://www.apple.com/legal/sla/docs/macOSSequoia.pdf), section 2B(iii) (the [macOS Tahoe](https://www.apple.com/legal/sla/docs/macOSTahoe.pdf) text follows the same model) | Up to two additional copies "within virtual operating system environments on each **Apple-branded computer** you own or control", for development, testing, macOS Server or personal use. The same section forbids using macOS to run iOS in a VM on the Mac beyond what it allows. | Virtualizing macOS is **licensed on Apple hardware only**. OSX-KVM and Docker-OSX on a regular PC are outside the license, for any purpose. |
| [Xcode and Apple SDKs Agreement](https://www.apple.com/legal/sla/docs/xcode.pdf), section 2.7 | Forbids to "install, use or run the Apple Software ... on any non-Apple-branded computer or device, **or to enable others to do so**", and forbids reverse engineering, except where applicable law does not allow the restriction. | Running Xcode/Simulator outside a Mac breaches the license. The "enable others" wording directly targets anyone **distributing a tool or recipe** for it. |
| [iOS and iPadOS 26 SLA](https://www.apple.com/legal/sla/docs/iOS26_iPadOS26.pdf), section 2 | License to use the software "on a single **Apple-branded Device**"; forbids decompiling, reverse engineering, decrypting or modifying, with the same applicable-law caveat. | Running iOS in an emulator on a PC and patching the firmware (required by every open project) goes against the license. |
| [macOS SLA](https://www.apple.com/legal/sla/docs/macOSSequoia.pdf), section 3 | Allows leasing macOS **on Apple hardware** for "Permitted Developer Services" (CI, build, testing), with a minimum period of 24 consecutive hours and exclusive use by the lessee. | This is the legal basis for cloud Macs (AWS EC2 Mac, MacStadium, etc.): the licensed path for people without a Mac. |

Breaching a license is first of all a **breach of contract** (civil liability). It becomes
a copyright matter when there is reproduction or use beyond the license, and that is where
the laws below come in.

### United States: DMCA §1201 and the Corellium case

- **[17 U.S.C. §1201](https://www.law.cornell.edu/uscode/text/17/1201)** forbids
  circumventing technological protection measures (§1201(a)(1)) and, separately,
  **trafficking** in circumvention tools (§1201(a)(2) and (b)). The statute has its own
  exceptions for reverse engineering for interoperability (§1201(f)) and for security
  testing (§1201(j)).
- **Copyright Office exemptions (2024)**: the
  [ninth triennial proceeding](https://www.copyright.gov/1201/2024/index.html)
  ([final rule, 89 FR 85437](https://www.govinfo.gov/content/pkg/FR-2024-10-28/pdf/2024-24563.pdf))
  renewed the smartphone *jailbreaking* exemption (to interoperate with lawfully obtained
  apps) and the **good-faith security research** exemption. They last three years (until
  October 2027) and cover only the **act** of circumvention, never trafficking in tools:
  §1201 itself limits administrative exemptions to the §1201(a)(1) prohibition.
- **[Apple v. Corellium](https://media.ca11.uscourts.gov/opinions/unpub/files/202112835.pdf)**:
  Apple sued Corellium in 2019 for selling virtual iPhones. In 2020 the district court found
  the product to be fair use; in May 2023 the 11th Circuit affirmed fair use on the iOS
  copyright claim, because it is a **transformative security research** tool, but sent the
  §1201 claim back for reconsideration
  ([Copyright Office summary](https://www.copyright.gov/fair-use/summaries/Apple-Inc-v-Corellium-LLC-21-12835-11th-Cir-2023.pdf),
  [EFF](https://www.eff.org/deeplinks/2023/05/federal-appeals-court-gets-it-fair-use-protects-security-research-tools)).
  In December 2023 the parties reached a
  [confidential settlement](https://www.theregister.com/software/2023/12/18/apple-corellium-settle-ios-virtualization-case/1152994).
  Takeaways: (1) the ruling is not binding precedent (it is unpublished); (2) the winning
  argument was **security research**, not "testing my app"; (3) the §1201 question was
  never decided on the merits; (4) it took four years of litigation against a company with
  the money to defend itself.

### Brazil: Law 9.609/98 and Law 9.610/98

- **[Law 9.609/98](https://www.planalto.gov.br/ccivil_03/leis/l9609.htm)** (Software Law):
    - Art. 9: "O uso de programa de computador no País será objeto de contrato de licença"
      (the use of software in Brazil is governed by a license agreement). So Apple's license
      defines the permitted use here too.
    - Art. 6 lists what does **not** infringe the rights holder: backup copy, didactic
      quotation, functional similarity and, in item IV, the integration of a program into
      an application or operating system, technically indispensable to the user's needs,
      "desde que para o uso exclusivo de quem a promoveu" (for the exclusive use of whoever
      did it). There is no broad reverse engineering or security research exception; item
      IV is narrow and **personal** (it does not cover distributing the integration).
    - Art. 12: infringing the copyright of a program is a **crime**, punishable by six
      months to two years of detention or a fine; when it is reproduction "para fins de
      comércio" (for commercial purposes), one to four years of imprisonment plus a fine
      (§1), and §2 reaches anyone who sells or distributes a copy made in breach.
- **[Law 9.610/98](https://www.planalto.gov.br/ccivil_03/leis/l9610.htm)** (Copyright Law):
  art. 7 §1 applies it to software where relevant, and art. 107 makes anyone who alters,
  removes or disables technical devices that restrict copying of protected works **civilly**
  liable (damages). It is the civil-only counterpart of the DMCA anti-circumvention rule.

### Personal research × distributing a tool × commercial use

| Scenario | Risk | Why |
| --- | --- | --- |
| **Personal research**, distributing nothing, using firmware downloaded from Apple | Low to medium | Breaches the license (contract), but rights holders rarely act against private use. In the US the security research exemption helps if the purpose really is security; "testing my app" is not security research. Brazil has no equivalent exception. |
| **Distributing a tool or recipe** (the SDK publishing a script, image or step-by-step guide) | High | It is the Xcode license's "enable others" and §1201(a)(2) trafficking. In Brazil, publishing the means and the steps makes the project a participant in the infringement. An MIT package on npm cannot restrict use to research. |
| **Commercial use** (testing a client's app, offering it as a service) | High | The macOS license explicitly forbids service bureau use outside section 3 (which requires Apple hardware). In Brazil, art. 12 §1 of Law 9.609 raises the penalty when there is a commercial purpose. |

### Firmware: does the user downloading their own IPSW solve it?

It solves **redistribution only**. Serious projects (such as vphone-windows, below)
redistribute nothing: the script downloads the firmware from Apple's servers on the user's
machine. That removes the project's problem of copying and distributing Apple binaries
(art. 12 §2 of Law 9.609; reproduction under US law). But it does **not** make the use
licensed: the IPSW and Xcode are still governed by licenses that require Apple hardware,
and every emulator patches the firmware so it accepts the virtual hardware, which runs into
the ban on modification and the anti-circumvention rules.

## State of each approach

### Virtual iOS device

- **[alephsecurity/xnu-qemu-arm64](https://github.com/alephsecurity/xnu-qemu-arm64)**: a
  2019 proof of concept that boots the iOS 12 kernel on QEMU to a shell; no graphical
  interface. Historical value only.
- **[TrungNguyen1909/qemu-t8030](https://github.com/TrungNguyen1909/qemu-t8030)**: emulates
  an iPhone 11 running **iOS 14.0 beta 5**
  ([NixOS wiki guide](https://wiki.nixos.org/wiki/IOS_Emulation)). The repository was
  **archived in April 2023**. According to
  [eShard's write-up](https://www.eshard.com/blog/emulating-ios-14-with-qemu-part2),
  SpringBoard comes up, but touch needed a workaround (`backboardd` refused VNC input) and
  opening Settings crashed SpringBoard; installing an app requires firmware with
  AMFI/signature checks disabled. iOS 14 also cannot run current React Native, which needs
  iOS 15.1 or later.
- **Corellium** ([cellebrite.com](https://cellebrite.com/en/products/corellium/trial/)):
  commercial virtual iPhones, now part of Cellebrite, aimed at security research and
  testing. Runs on ARM servers, charges per device-hour/core and does not run locally on
  WSL. Proof that it is technically possible, and the reference legal case.
- **vphone-cli → vphone-linux → vphone-windows** (the 2026 news):
    - [vphone-cli](https://github.com/Lakr233/vphone-cli) runs a full **iOS 27** as a VM on
      an **Apple Silicon Mac**, using the iPhone research virtual machine Apple ships in the
      [Private Cloud Compute Virtual Research Environment](https://security.apple.com/blog/pcc-security-research/).
      Apple does not officially support this use of the firmware
      ([InfoQ, Sep 2026](https://www.infoq.com/news/2026/09/ios-27-virtualization/)).
    - vphone-linux ported the stack to Linux with QEMU + Metal-to-Vulkan translation, and
      [atomsprout/vphone-windows](https://github.com/atomsprout/vphone-windows) (v0.5.50,
      2026-12-17, "early proof of feasibility") runs the virtual iPhone in a window on
      Windows x64. It downloads about 13.5 GB of firmware from Apple, needs **WSL2 to
      create the image** (hours of processing, ~150 GiB free), a Vulkan GPU (tested only on
      NVIDIA) and 16 GB of RAM or more. It installs `.ipa` files **without FairPlay
      encryption**; Apple ID, the App Store and iMessage do not work; the camera opens with
      no picture; a jailbreak menu installs a package manager. On the author's machine
      (i9-14900F, RTX 4080 Super) apps launch in 3.5 to 5 s
      ([Notebookcheck](https://www.notebookcheck.net/Virtual-iPhone-Duo-runs-iOS-27-1-on-Windows-and-folds.1472618.0.html),
      [TechRadar](https://www.techradar.com/pro/open-source-project-lets-you-run-ios-on-windows-without-any-apple-hardware)).
    - It is the first open project that comes close to item 1 of the issue. But: this
      research could not verify a README or status for vphone-linux itself; everything is
      a 0.x release tested on a single machine; and the legal model is the same (Apple
      firmware outside Apple hardware, with patches).

### Virtual macOS + Simulator

- **[kholia/OSX-KVM](https://github.com/kholia/OSX-KVM) /
  [sickcodes/Docker-OSX](https://github.com/sickcodes/Docker-OSX)**: x86 macOS on QEMU/KVM.
  It works on WSL2 with `nestedVirtualization` (Windows 11), but **without GPU
  acceleration** (an open item in Docker-OSX's TODO), which makes the Simulator slow. The
  end is certain:
  [macOS Tahoe 26 is the last release for Intel](https://www.macrumors.com/2025/06/09/intel-macs-no-more-updates/)
  and macOS 27 is Apple Silicon only; upcoming Xcode versions will require a macOS that
  does not run in an x86 VM. And it is outside the license (section 2B(iii)) in every
  scenario.
- **[Darling](https://github.com/darlinghq/darling)**: a Wine-style compatibility layer.
  Many command-line tools work; GUI support is "in active development" and its own README
  says "Xcode itself doesn't run yet". There is no sign of `simctl` or the Simulator
  working: the Simulator depends on macOS frameworks, CoreSimulator and
  Hypervisor.framework virtualization that Darling does not implement.
- **[UTM](https://mac.getutm.app/)**: virtualizes macOS only **on Apple Silicon Macs**,
  through Virtualization.framework. Legal (section 2B(iii)), but it does not apply to
  Linux/WSL.

### React Native on the virtual device

Not tested (no proof of concept). What the architecture lets us say:

- **The right build**: a virtual iPhone runs **device** iOS (arm64 `iphoneos`). The EAS
  **simulator** build (`"simulator": true`) does not run on it. It would need a device
  build, which on EAS requires Apple credentials, or an unsigned `.ipa` installed on an
  iOS with signature checks disabled (jailbreak), which the issue puts out of scope.
- **Hermes**: on iOS, Hermes already runs without a JIT (iOS does not allow JIT for
  third-party apps), so there is no functional blocker; the cost is the emulated CPU. On
  x86 there is no KVM for an ARM64 guest, so QEMU uses **TCG** (binary translation),
  typically several times slower than native. The vphone-windows numbers (3.5 to 5 s to
  launch an app on a high-end desktop) give the order of magnitude.
- **Fabric and native modules**: the New Architecture uses the same UIKit APIs as any app,
  so there is no reason for it to fail beyond performance. **The camera does not work** on
  vphone-windows (it opens with no picture), same as the Xcode Simulator. AsyncStorage and
  `expo-secure-store` rely on the file system and Keychain, which virtual iOS has, but this
  was not verified.

### WSL2: nested KVM and GPU

- The [`.wslconfig` documentation](https://learn.microsoft.com/en-us/windows/wsl/wsl-config)
  lists `nestedVirtualization` (default `true`, Windows 11 only) and `gpuSupport` (default
  `true`). The [Android emulator from WSL2](../wsl-android-emulator.md) page already shows
  how to check `/dev/kvm`.
- **KVM does not help the virtual iPhone**: KVM accelerates a guest with the **same**
  architecture as the host. iOS is ARM64 and the PC is x86-64, so emulation is pure TCG
  either way. Nested KVM only serves the x86 macOS path (OSX-KVM), which is exactly the
  path outside the license and with an expiry date.
- **GPU**: the GPU in WSL2 is paravirtualized through `/dev/dxg` (D3D12). There are recent
  reports of WSLg falling back to software rendering (`llvmpipe`) on several machines
  ([microsoft/wslg#1399](https://github.com/microsoft/wslg/issues/1399),
  [NVIDIA forum](https://forums.developer.nvidia.com/t/wsl2-ubuntu-24-04-lts-nvidia-gpu-detected-but-wslg-not-working-opengl-llvmpipe/347383)).
  That is why vphone-windows uses WSL2 only to **create** the image and runs the virtual
  iPhone natively on Windows, with Vulkan going straight to the driver.

## Feasibility matrix

| Approach | Legal risk | Technical maturity | Effort | Runs on WSL2? |
| --- | --- | --- | --- | --- |
| EAS simulator build + [Appetize.io](https://appetize.io) ([iOS without a Mac](ios-without-mac.md)) | **None** (macOS licensed on Apple hardware, by the providers) | Production | Low | Yes (all in the cloud, through the browser) |
| Rented cloud Mac (AWS EC2 Mac, MacStadium, Scaleway) | **None** (macOS SLA section 3) | Production | Low to medium, hourly cost (24 h minimum under section 3) | Yes (SSH/VNC from WSL) |
| Corellium | Low for the user (a commercial service that answers for its model) | Production, security focus | Low, high cost | Yes (in the cloud); not local |
| vphone-windows / vphone-linux | High (Apple firmware outside Apple hardware, patched; distributing a recipe = "enable others") | Experimental (v0.x, one test machine) | High (hours to create the image, NVIDIA GPU, device build) | Partial: WSL2 only creates the image; runs on Windows |
| qemu-t8030 / xnu-qemu-arm64 | High | Abandoned (iOS 14 beta, archived in 2023) | Very high | Technically yes (TCG), in practice no |
| OSX-KVM / Docker-OSX + Xcode Simulator | High (breaches 2B(iii) and the Xcode agreement) | Works today, no GPU; dies after macOS 26 | Medium | Yes, with nested KVM; no graphics acceleration |
| Darling + `simctl`/Simulator | Medium (Xcode license) | Does not work (Xcode does not run) | Not feasible | No |

## Scope

Even if an approach matured, it would **not** go into the package: under the project's
dependency rule, the SDK is an app library (UI, native adapters) and an emulator is not SDK
surface. At most it would be a recipe in the documentation, and that is exactly the recipe
the "distributing a tool" legal risk advises against.

## Proof of concept

**There is none.** A proof of concept would require downloading iOS firmware or a macOS
image and patching them to run outside Apple hardware, which breaches the licenses analyzed
above. The research was desk-only by deliberate choice.

## Decision

**Discard** the virtual iOS device and the virtual macOS as project deliverables, whether
in the SDK, as a separate tool or as a documentation recipe.

Rationale:

1. **Legal**: every local path depends on running Apple software outside Apple hardware,
   against an express clause in all three licenses, and documenting the steps is precisely
   the highest-risk scenario ("enable others", §1201 trafficking, a crime under art. 12 of
   Law 9.609 when there is a commercial purpose). The Corellium precedent protects
   **security research**, not app testing, and ended in a settlement.
2. **Technical**: the only live project (vphone-windows) is 0.x, tested on one machine,
   runs outside WSL2, needs a device build and has no camera. The x86 macOS path has an
   expiry date (macOS 26 is the last for Intel).
3. **Cost-benefit**: the cloud path already solves "see the app running on iOS" with no
   Mac, iPhone or Apple ID, at zero legal risk.

### What would change the decision

- Apple licensing an iOS VM for development outside Apple hardware (today the PCC research
  VM ships only for Apple Silicon Macs, with no official support for this use).
- A published (binding) court ruling extending Corellium's fair use to app compatibility
  testing, or a triennial §1201 exemption covering this use.
- An IP lawyer's opinion reaching a different conclusion for the Brazilian scenario.
- On the technical side, vphone-linux/vphone-windows reaching 1.0 with stable Linux and
  WSL2 support, **combined with** one of the legal changes above. Technical progress alone
  is not enough.

## Recommended path today

1. **See the app on iOS, with nothing from Apple**: a `simulator` profile in `eas.json`, a
   build on EAS and a run on Appetize.io, as in [iOS without a Mac](ios-without-mac.md).
2. **Debug for real in the Simulator** (inspector, logs, `xcrun simctl`): rent a cloud Mac
   for a few hours or days and reach it over SSH/VNC from WSL. Providers operate under
   section 3 of the macOS SLA.
3. **Test a native module the Simulator lacks** (camera, push, real biometrics): physical
   device only, with a signed build (Apple Developer Program) through EAS.

## Recap

- Virtualizing macOS is licensed on Apple hardware only; the same goes for Xcode and iOS,
  and the Xcode license also forbids "enabling others".
- Downloading your own firmware avoids **redistribution**, but does not make the use
  licensed.
- vphone-windows (Dec 2026) is the first open virtual iPhone with iOS 27 on an x86 PC, but
  it is experimental and legally fragile; qemu-t8030 is archived; Darling does not run
  Xcode; OSX-KVM ends after macOS 26.
- WSL2 nested KVM does not accelerate iOS (ARM64 on x86 is always TCG).
- Decision: **discard**. Use EAS + Appetize or a cloud Mac.

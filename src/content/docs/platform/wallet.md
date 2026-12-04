---
title: "Wallet"
description: "The Almena ID wallet for iPhone and Mac."
sidebar:
  order: 2
---

The Almena ID wallet (`id.almena.wallet`) implements the client specification in its wallet role ([client](/v2026-12-beta/client/)), v2026-12-beta.

> **Status:** early development, before the first release. The app is still the initial scaffold; the wallet features land as the implementation of the specification progresses.

## Stack

- **Tauri 2** for both targets, with the backend in Rust.
- **React 19 + TypeScript** frontend, built with Vite, dependencies with pnpm.
- Platform features that Tauri does not cover are **native Swift plugins** behind a Rust interface.

## Platforms

| Platform | Minimum version | Architecture | Devices |
|---|---|---|---|
| iOS | iOS 27 | arm64 | iPhone |
| macOS | macOS 27 | Apple Silicon only (arm64) | Mac with an M-series chip |

Android, iPadOS-specific layouts, Windows, Linux and the web are out of scope for now. The code should not block them.

## Platform capabilities on Apple

The specification lists generic platform capabilities ([client, "Platform capabilities"](/v2026-12-beta/client/)). We implement them with:

| Capability | Apple technology |
|---|---|
| Hardware key store | Secure Enclave, through Keychain and CryptoKit |
| Local user verification | LocalAuthentication: Face ID / Touch ID, device passcode as fallback |
| End-to-end encrypted synchronization | iCloud Keychain |
| System push notifications | APNs |
| Proximity communication | Network framework / Multipeer Connectivity |
| Camera | AVFoundation |

Before using any Apple service, it is checked against what the specification allows about the platform provider's access to data.

## Languages

The wallet follows the system language, falling back to English. Forms and data from entities are translated as the [protocols](/v2026-12-beta/protocols/) define.

## Deviations and open decisions

1. **The wallet on macOS.** The client specification places the wallet on mobile devices. We also target macOS on Apple Silicon, treating a Mac as one more device of the person, held to the same requirements as a phone.
2. **Post-quantum keys in the Secure Enclave.** Whether the algorithms the specification asks for can be kept in the Secure Enclave is to be confirmed before implementing key storage.

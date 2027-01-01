# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Abstract DB layer (`lib/db/`) with Firestore and Supabase implementations, switched by `DB_PROVIDER` env variable
- Supabase tables for profiles, chats, and messages
- Superadmin user access management actions and form

### Changed

- Chat API and user profile handling now use the abstract `DB` interface
- Renamed `lib/guard.ts` to `lib/guards.ts`

### Fixed

- Role-based access enforcement for admin and superadmin pages on the server

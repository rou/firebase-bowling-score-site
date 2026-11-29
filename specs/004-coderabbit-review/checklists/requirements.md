# Specification Quality Checklist: PR を作ったら、日本語のレビューが自動で付くようにする

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-11-29
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] No implementation details (languages, frameworks, APIs)
- [x] Focused on user value and business needs
- [x] Written for non-technical stakeholders
- [x] All mandatory sections completed

## Requirement Completeness

- [x] No [NEEDS CLARIFICATION] markers remain
- [x] Requirements are testable and unambiguous
- [x] Success criteria are measurable
- [x] Success criteria are technology-agnostic (no implementation details)
- [x] All acceptance scenarios are defined
- [x] Edge cases are identified
- [x] Scope is clearly bounded
- [x] Dependencies and assumptions identified

## Feature Readiness

- [x] All functional requirements have clear acceptance criteria
- [x] User scenarios cover primary flows
- [x] Feature meets measurable outcomes defined in Success Criteria
- [x] No implementation details leak into specification

## Notes

- 機能そのものがレビューの仕組み（CodeRabbit）の設定なので、その名前と設定のファイル名（`.coderabbit.yaml`、
  Issue での指定）は、背景と Assumptions に限って書いた。FR と SC は振る舞いで書き、設定の項目名は書いていない。
- SC-001・SC-002 は自動テストでは確かめられず、設定を入れたあとの PR で目で確かめる（Assumptions に記載）。
- Issue #2・#3 の指定で決まらない点（下書きの扱い、`main` 以外に向けた PR）は、`/speckit-clarify`
  （2026-11-29）で利用者が決めた。どちらも自動のレビューの対象にする。[NEEDS CLARIFICATION] は無し。

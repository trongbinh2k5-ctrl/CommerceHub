# BerylCore documentation

Start with the [project overview and local demo](../README.md), [test results](testing.md) or [deployment guide](deployment.md). The store interface and operator manuals are in Vietnamese.

## Store operations

| Task | Guide |
| --- | --- |
| Find the code behind a screen or workflow | [Operator manual](guides/HUONG-DAN-TU-VAN-HANH.md) · [Client guide](../client/README.md) |
| Manage access | [Administrator accounts](guides/HUONG-DAN-TAO-VA-XOA-ADMIN.md) · [Staff accounts](guides/STAFF-MANAGEMENT.md) |
| Maintain products | [Excel imports and exports](guides/EXCEL-GUIDE.md) · [Catalog sources](guides/CATALOG-SOURCES.md) |
| Handle customer requests | [Chat and staff handoff](guides/CHAT-GUIDE.md) · [Manual refunds](guides/REFUND-GUIDE.md) |
| Update the visual identity | [Brand guide](guides/BRAND-GUIDE.md) · [Asset sources](../client/ASSETS.md) |

## Integrations

- [Vercel storefront and Render API](deployment.md) and [single-service Render setup](integrations/DEPLOY-RENDER.md)
- [Gmail API with Google Cloud OAuth](integrations/GMAIL-API-SETUP.md) and [SMTP alternative](integrations/GMAIL-SETUP.md)
- [SePay](integrations/SEPAY-SETUP.md) and [GHN staging](integrations/GHN-SETUP.md)
- [Legacy VNPAY integration](integrations/VNPAY-SETUP.md) for existing orders

## Engineering notes

- [Testing and reproduction](testing.md) · [CI workflow](../.github/workflows/ci.yml)
- [API security notes](../server/SECURITY.md) · [Security study notes](guides/SECURITY-STUDY.md) · [Project walkthrough](guides/INTERVIEW-GUIDE.md)

## Historical reports

The following reports describe the code on their original review dates. Local screenshots and raw test logs referenced in them are excluded from Git. Use [the current test guide](testing.md) for reproducible checks.

- [Earlier audit](archive/AUDIT-REPORT.md) · [Feature review](archive/COMPLETENESS.md) · [November review](archive/FINAL-REVIEW-2026-11-24.md)
- November QA reports for [9 November](archive/QA-REPORT-2026-11-09.md), [10 November](archive/QA-REPORT-2026-11-10.md), [12 November](archive/QA-REPORT-2026-11-12.md) and [24 November](archive/QA-REPORT-2026-11-24.md)
- [Security review](archive/SECURITY-REVIEW-2026-11-12.md) · [SePay fixes](archive/SEPAY-FIX-2026-11-19.md)
- API reports for [coupons](../server/COUPONS-TEST5-REPORT.md), [module 13](../server/MODULE13-TEST-REPORT.md) and [system tests](../server/SYSTEM-TEST-REPORT.md)

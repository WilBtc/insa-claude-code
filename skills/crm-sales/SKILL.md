# CRM & Sales Skill

**Version**: 1.0.0
**Purpose**: CRM management, sales pipeline, and customer relationship automation
**Target**: ERPNext, Bitrix24, HubSpot, Salesforce integration

## Overview

This skill provides Claude with CRM and sales expertise for managing customer relationships, sales pipelines, lead scoring, and business process automation.

## Capabilities

### CRM Operations
- **Contact Management**: Customer profiles, segmentation, lifecycle tracking
- **Lead Management**: Lead capture, scoring, qualification, assignment
- **Deal Management**: Pipeline stages, forecasting, win/loss analysis
- **Activity Tracking**: Calls, emails, meetings, tasks

### Sales Pipeline
- **Stage Management**: Customizable pipeline stages
- **Forecasting**: Revenue prediction, probability weighting
- **Analytics**: Conversion rates, velocity, bottleneck analysis
- **Reporting**: Performance dashboards, KPIs

### Automation
- **Workflows**: Automated task creation, notifications
- **Email Sequences**: Drip campaigns, follow-up automation
- **Lead Scoring**: Rule-based and ML scoring models
- **Integration**: API connections with external systems

### Supported Platforms
- ERPNext CRM
- Bitrix24
- HubSpot
- Salesforce
- Pipedrive
- Zoho CRM

## Sales Metrics Reference

### Key Performance Indicators
```
Lead Metrics:
- Lead Response Time (target: < 5 minutes)
- Lead Conversion Rate (benchmark: 10-15%)
- Cost Per Lead (CPL)
- Lead Source ROI

Pipeline Metrics:
- Average Deal Size
- Sales Cycle Length
- Win Rate (benchmark: 20-30%)
- Pipeline Velocity = (Opportunities × Win Rate × Avg Deal) / Cycle Length

Activity Metrics:
- Calls per Day
- Emails Sent/Opened/Replied
- Meetings Scheduled
- Proposals Sent
```

### Sales Stage Probabilities
| Stage | Typical Probability | Actions |
|-------|---------------------|---------|
| Prospect | 10% | Initial outreach |
| Qualified | 20% | Needs assessment |
| Proposal | 40% | Solution presentation |
| Negotiation | 60% | Terms discussion |
| Verbal Commit | 80% | Contract prep |
| Closed Won | 100% | Onboarding |

## Pipeline Templates

### B2B Software Sales
```
1. Lead (10%)
2. Discovery Call (20%)
3. Demo Scheduled (30%)
4. Demo Completed (40%)
5. Proposal Sent (50%)
6. Negotiation (70%)
7. Contract Sent (85%)
8. Closed Won (100%)
```

### Professional Services
```
1. Inquiry (10%)
2. Consultation (25%)
3. Scoping (40%)
4. Proposal (55%)
5. Review (70%)
6. Approval (85%)
7. Contract (95%)
8. Closed (100%)
```

## Quick Commands

### ERPNext CRM
```python
# Create Lead
frappe.get_doc({
    "doctype": "Lead",
    "lead_name": "John Doe",
    "email_id": "john@example.com",
    "source": "Website",
    "status": "Open"
}).insert()

# Convert Lead to Opportunity
opportunity = frappe.get_doc({
    "doctype": "Opportunity",
    "opportunity_from": "Lead",
    "party_name": lead.name,
    "opportunity_type": "Sales"
}).insert()
```

### Bitrix24 API
```javascript
// Create Deal
BX24.callMethod('crm.deal.add', {
    fields: {
        TITLE: 'New Deal',
        STAGE_ID: 'NEW',
        CONTACT_ID: 123,
        OPPORTUNITY: 10000,
        CURRENCY_ID: 'USD'
    }
});

// Update Deal Stage
BX24.callMethod('crm.deal.update', {
    id: dealId,
    fields: { STAGE_ID: 'NEGOTIATION' }
});
```

### HubSpot API
```python
from hubspot import HubSpot
client = HubSpot(access_token='YOUR_TOKEN')

# Create Contact
contact = client.crm.contacts.basic_api.create({
    "properties": {
        "email": "contact@example.com",
        "firstname": "John",
        "lastname": "Doe"
    }
})

# Create Deal
deal = client.crm.deals.basic_api.create({
    "properties": {
        "dealname": "New Opportunity",
        "amount": "10000",
        "pipeline": "default",
        "dealstage": "appointmentscheduled"
    }
})
```

## Lead Scoring Model

### Demographic Scoring
| Factor | Score |
|--------|-------|
| Company Size > 500 | +15 |
| Decision Maker Title | +20 |
| Target Industry | +10 |
| Geographic Match | +5 |

### Behavioral Scoring
| Action | Score |
|--------|-------|
| Website Visit | +1 |
| Content Download | +5 |
| Pricing Page View | +10 |
| Demo Request | +25 |
| Email Reply | +15 |

### Qualification Threshold
- Hot Lead: 75+
- Warm Lead: 50-74
- Cold Lead: 25-49
- Not Qualified: < 25

## Integration Points

- Works with `fullstack-dev` for CRM customization
- Integrates with `cluster-vpn` for secure access
- Email integration with company mail servers

---

**Maintained by**: INSA Automation Corp

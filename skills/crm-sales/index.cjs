/**
 * CRM & Sales Skill
 * CRM management, sales pipeline, and customer relationship automation
 *
 * @version 1.0.0
 * @author INSA Automation Corp
 */

class CRMSalesSkill {
    constructor() {
        this.name = 'crm-sales';
        this.version = '1.0.0';
        this.cacheEnabled = true;
        this.cacheTTL = 300;
    }

    async initialize() {
        return { success: true, skill: this.name, version: this.version };
    }

    /**
     * Lead Scoring
     */
    async scoreLead({ lead, scoringModel = 'default' }) {
        const demographicScore = this._calculateDemographicScore(lead);
        const behavioralScore = this._calculateBehavioralScore(lead);
        const totalScore = demographicScore + behavioralScore;

        const qualification = totalScore >= 75 ? 'HOT' :
                            totalScore >= 50 ? 'WARM' :
                            totalScore >= 25 ? 'COLD' : 'NOT_QUALIFIED';

        return {
            lead: lead.name || lead.email,
            scores: {
                demographic: demographicScore,
                behavioral: behavioralScore,
                total: totalScore
            },
            qualification,
            factors: this._getScoreFactors(lead),
            recommendations: this._getLeadRecommendations(qualification, lead),
            nextAction: this._suggestNextAction(qualification)
        };
    }

    /**
     * Pipeline Analysis
     */
    async analyzePipeline({ deals = [], stages = null }) {
        if (!stages) {
            stages = this._defaultStages();
        }

        const stageAnalysis = {};
        let totalValue = 0;
        let weightedValue = 0;

        for (const stage of stages) {
            const stageDeals = deals.filter(d => d.stage === stage.name);
            const stageValue = stageDeals.reduce((sum, d) => sum + (d.value || 0), 0);
            totalValue += stageValue;
            weightedValue += stageValue * (stage.probability / 100);

            stageAnalysis[stage.name] = {
                count: stageDeals.length,
                value: stageValue,
                weightedValue: stageValue * (stage.probability / 100),
                avgDealSize: stageDeals.length > 0 ? stageValue / stageDeals.length : 0,
                probability: stage.probability
            };
        }

        // Calculate conversion rates between stages
        const conversionRates = this._calculateConversionRates(stageAnalysis, stages);

        // Identify bottlenecks
        const bottlenecks = this._identifyBottlenecks(stageAnalysis, stages);

        return {
            summary: {
                totalDeals: deals.length,
                totalPipelineValue: totalValue,
                weightedPipelineValue: weightedValue,
                avgDealSize: deals.length > 0 ? totalValue / deals.length : 0
            },
            stageAnalysis,
            conversionRates,
            bottlenecks,
            forecast: this._generateForecast(stageAnalysis, stages),
            recommendations: this._getPipelineRecommendations(stageAnalysis, conversionRates)
        };
    }

    /**
     * Sales Velocity Calculator
     */
    async calculateVelocity({ deals = [], period = 'monthly' }) {
        const wonDeals = deals.filter(d => d.status === 'won');
        if (wonDeals.length === 0) {
            return { error: 'No won deals to analyze' };
        }

        const totalValue = wonDeals.reduce((sum, d) => sum + (d.value || 0), 0);
        const avgDealSize = totalValue / wonDeals.length;
        const avgCycleLength = wonDeals.reduce((sum, d) => sum + (d.cycleLength || 30), 0) / wonDeals.length;
        const winRate = wonDeals.length / deals.length;

        // Pipeline velocity formula
        const pipelineVelocity = (deals.length * winRate * avgDealSize) / avgCycleLength;

        // Period multiplier
        const periodMultipliers = { daily: 1, weekly: 7, monthly: 30, quarterly: 90 };
        const multiplier = periodMultipliers[period] || 30;

        return {
            metrics: {
                numberOfOpportunities: deals.length,
                winRate: (winRate * 100).toFixed(1) + '%',
                avgDealSize: avgDealSize.toFixed(2),
                avgCycleLength: avgCycleLength.toFixed(0) + ' days'
            },
            velocity: {
                daily: pipelineVelocity.toFixed(2),
                [period]: (pipelineVelocity * multiplier).toFixed(2)
            },
            benchmarks: {
                industry: 'Varies by industry',
                improvement: this._suggestVelocityImprovements(winRate, avgDealSize, avgCycleLength)
            }
        };
    }

    /**
     * Customer Segmentation
     */
    async segmentCustomers({ customers = [], criteria = 'rfm' }) {
        if (criteria === 'rfm') {
            return this._rfmSegmentation(customers);
        } else if (criteria === 'value') {
            return this._valueSegmentation(customers);
        } else if (criteria === 'lifecycle') {
            return this._lifecycleSegmentation(customers);
        }
        return { error: `Unknown criteria: ${criteria}` };
    }

    /**
     * Generate Sales Report
     */
    async generateReport({ data, period, format = 'summary' }) {
        const report = {
            period,
            generatedAt: new Date().toISOString(),
            metrics: {},
            trends: {},
            insights: []
        };

        // Calculate metrics
        const deals = data.deals || [];
        const activities = data.activities || [];

        report.metrics = {
            totalRevenue: deals.filter(d => d.status === 'won').reduce((s, d) => s + (d.value || 0), 0),
            dealsWon: deals.filter(d => d.status === 'won').length,
            dealsLost: deals.filter(d => d.status === 'lost').length,
            winRate: deals.length > 0 ?
                ((deals.filter(d => d.status === 'won').length / deals.filter(d => d.status !== 'open').length) * 100).toFixed(1) + '%' : '0%',
            avgDealSize: deals.filter(d => d.status === 'won').length > 0 ?
                (deals.filter(d => d.status === 'won').reduce((s, d) => s + (d.value || 0), 0) / deals.filter(d => d.status === 'won').length).toFixed(2) : 0,
            activitiesCompleted: activities.filter(a => a.completed).length,
            newLeads: data.leads?.filter(l => l.new)?.length || 0
        };

        // Generate insights
        report.insights = this._generateInsights(report.metrics, data);

        if (format === 'detailed') {
            report.dealBreakdown = this._dealBreakdown(deals);
            report.activityBreakdown = this._activityBreakdown(activities);
        }

        return report;
    }

    /**
     * Workflow Automation Suggestions
     */
    async suggestAutomations({ processes = [], painPoints = [] }) {
        const automations = [];

        // Standard CRM automations
        const standardAutomations = [
            {
                name: 'Lead Assignment',
                trigger: 'New lead created',
                action: 'Auto-assign to sales rep based on territory/round-robin',
                benefit: 'Reduce response time',
                complexity: 'LOW'
            },
            {
                name: 'Follow-up Reminder',
                trigger: 'No activity for 3 days',
                action: 'Create task for follow-up',
                benefit: 'Prevent deals from going stale',
                complexity: 'LOW'
            },
            {
                name: 'Lead Scoring Update',
                trigger: 'Lead activity (email open, page visit)',
                action: 'Update lead score automatically',
                benefit: 'Real-time qualification',
                complexity: 'MEDIUM'
            },
            {
                name: 'Deal Stage Notification',
                trigger: 'Deal moves to Negotiation',
                action: 'Notify manager, create contract task',
                benefit: 'Speed up closing process',
                complexity: 'LOW'
            },
            {
                name: 'Win/Loss Analysis',
                trigger: 'Deal closed',
                action: 'Send survey, log competitor info',
                benefit: 'Continuous improvement data',
                complexity: 'MEDIUM'
            }
        ];

        // Match automations to pain points
        for (const auto of standardAutomations) {
            const relevance = this._calculateRelevance(auto, painPoints);
            if (relevance > 0.5 || painPoints.length === 0) {
                automations.push({ ...auto, relevance: relevance.toFixed(2) });
            }
        }

        return {
            suggestedAutomations: automations,
            implementationOrder: automations.sort((a, b) => {
                const complexityOrder = { LOW: 1, MEDIUM: 2, HIGH: 3 };
                return complexityOrder[a.complexity] - complexityOrder[b.complexity];
            }),
            estimatedTimeSavings: this._estimateTimeSavings(automations)
        };
    }

    /**
     * Email Template Generator
     */
    async generateEmailTemplate({ type, context = {} }) {
        const templates = {
            'cold-outreach': this._coldOutreachTemplate(context),
            'follow-up': this._followUpTemplate(context),
            'proposal': this._proposalTemplate(context),
            'win-back': this._winBackTemplate(context),
            'meeting-request': this._meetingRequestTemplate(context)
        };

        const template = templates[type];
        if (!template) {
            return {
                error: `Unknown template type: ${type}`,
                available: Object.keys(templates)
            };
        }

        return {
            type,
            subject: template.subject,
            body: template.body,
            variables: template.variables,
            tips: template.tips
        };
    }

    // Private helper methods
    _calculateDemographicScore(lead) {
        let score = 0;
        if (lead.companySize > 500) score += 15;
        else if (lead.companySize > 100) score += 10;
        else if (lead.companySize > 20) score += 5;

        if (['CEO', 'CTO', 'VP', 'Director'].some(t => lead.title?.includes(t))) score += 20;
        else if (['Manager', 'Lead'].some(t => lead.title?.includes(t))) score += 10;

        if (lead.targetIndustry) score += 10;
        if (lead.geographicMatch) score += 5;

        return Math.min(50, score);
    }

    _calculateBehavioralScore(lead) {
        let score = 0;
        const actions = lead.actions || [];

        for (const action of actions) {
            switch (action.type) {
                case 'website_visit': score += 1; break;
                case 'content_download': score += 5; break;
                case 'pricing_view': score += 10; break;
                case 'demo_request': score += 25; break;
                case 'email_reply': score += 15; break;
                case 'meeting_attended': score += 20; break;
            }
        }

        return Math.min(50, score);
    }

    _getScoreFactors(lead) {
        const factors = [];
        if (lead.companySize > 100) factors.push({ factor: 'Company Size', impact: 'positive' });
        if (lead.actions?.some(a => a.type === 'demo_request')) factors.push({ factor: 'Demo Request', impact: 'positive' });
        if (!lead.email?.includes('@gmail') && !lead.email?.includes('@yahoo')) factors.push({ factor: 'Business Email', impact: 'positive' });
        return factors;
    }

    _getLeadRecommendations(qualification, lead) {
        const recs = {
            HOT: ['Immediate outreach', 'Schedule demo within 24h', 'Involve senior rep'],
            WARM: ['Nurture with content', 'Schedule discovery call', 'Add to email sequence'],
            COLD: ['Add to long-term nurture', 'Monitor engagement', 'Low-touch follow-up'],
            NOT_QUALIFIED: ['Archive or disqualify', 'Add to newsletter only', 'Review qualification criteria']
        };
        return recs[qualification] || [];
    }

    _suggestNextAction(qualification) {
        const actions = {
            HOT: 'Schedule demo call',
            WARM: 'Send case study email',
            COLD: 'Add to nurture sequence',
            NOT_QUALIFIED: 'Archive lead'
        };
        return actions[qualification];
    }

    _defaultStages() {
        return [
            { name: 'Lead', probability: 10 },
            { name: 'Qualified', probability: 20 },
            { name: 'Demo', probability: 40 },
            { name: 'Proposal', probability: 60 },
            { name: 'Negotiation', probability: 80 },
            { name: 'Closed Won', probability: 100 }
        ];
    }

    _calculateConversionRates(stageAnalysis, stages) {
        const rates = [];
        for (let i = 0; i < stages.length - 1; i++) {
            const current = stageAnalysis[stages[i].name];
            const next = stageAnalysis[stages[i + 1].name];
            const rate = current.count > 0 ? (next.count / current.count * 100).toFixed(1) : 0;
            rates.push({
                from: stages[i].name,
                to: stages[i + 1].name,
                rate: rate + '%'
            });
        }
        return rates;
    }

    _identifyBottlenecks(stageAnalysis, stages) {
        const bottlenecks = [];
        const entries = Object.entries(stageAnalysis);

        for (let i = 0; i < entries.length - 1; i++) {
            const [stage, data] = entries[i];
            const [nextStage, nextData] = entries[i + 1];
            if (data.count > 0 && nextData.count / data.count < 0.3) {
                bottlenecks.push({
                    stage,
                    issue: `Low conversion to ${nextStage}`,
                    suggestion: 'Review qualification criteria or follow-up process'
                });
            }
        }
        return bottlenecks;
    }

    _generateForecast(stageAnalysis, stages) {
        let forecast = 0;
        for (const stage of stages) {
            const data = stageAnalysis[stage.name];
            if (data) {
                forecast += data.value * (stage.probability / 100);
            }
        }
        return {
            weighted: forecast.toFixed(2),
            best_case: (forecast * 1.2).toFixed(2),
            worst_case: (forecast * 0.7).toFixed(2)
        };
    }

    _getPipelineRecommendations(stageAnalysis, conversionRates) {
        const recs = [];
        const stages = Object.keys(stageAnalysis);

        // Check for empty stages
        for (const stage of stages) {
            if (stageAnalysis[stage].count === 0 && stage !== 'Closed Won') {
                recs.push(`No deals in ${stage} - review lead generation`);
            }
        }

        // Check for low conversion
        for (const rate of conversionRates) {
            if (parseFloat(rate.rate) < 30) {
                recs.push(`Low conversion from ${rate.from} to ${rate.to} - review process`);
            }
        }

        if (recs.length === 0) {
            recs.push('Pipeline health looks good - maintain current processes');
        }

        return recs;
    }

    _suggestVelocityImprovements(winRate, avgDealSize, avgCycleLength) {
        const improvements = [];
        if (winRate < 0.25) improvements.push('Improve lead qualification to increase win rate');
        if (avgCycleLength > 60) improvements.push('Streamline sales process to reduce cycle length');
        improvements.push('Focus on higher-value opportunities to increase deal size');
        return improvements;
    }

    _rfmSegmentation(customers) {
        const segments = {
            champions: [],
            loyalCustomers: [],
            potentialLoyalists: [],
            atRisk: [],
            cantLoseThem: [],
            hibernating: [],
            lost: []
        };

        for (const c of customers) {
            const r = c.recency || 30;
            const f = c.frequency || 1;
            const m = c.monetary || 100;

            if (r < 30 && f > 5 && m > 500) segments.champions.push(c);
            else if (r < 60 && f > 3) segments.loyalCustomers.push(c);
            else if (r < 90 && f > 1) segments.potentialLoyalists.push(c);
            else if (r > 90 && f > 3 && m > 300) segments.atRisk.push(c);
            else if (r > 90 && m > 500) segments.cantLoseThem.push(c);
            else if (r > 180) segments.lost.push(c);
            else segments.hibernating.push(c);
        }

        return {
            method: 'RFM Analysis',
            segments: Object.entries(segments).map(([name, custs]) => ({
                segment: name,
                count: custs.length,
                strategy: this._getSegmentStrategy(name)
            }))
        };
    }

    _getSegmentStrategy(segment) {
        const strategies = {
            champions: 'Reward them. Early access to new products.',
            loyalCustomers: 'Upsell higher value products. Ask for referrals.',
            potentialLoyalists: 'Offer membership/loyalty program.',
            atRisk: 'Send personalized reactivation campaigns.',
            cantLoseThem: 'Win them back with renewals/new products.',
            hibernating: 'Offer relevant products and special discounts.',
            lost: 'Revive with major campaigns, otherwise focus elsewhere.'
        };
        return strategies[segment] || 'Standard engagement';
    }

    _valueSegmentation(customers) {
        const sorted = [...customers].sort((a, b) => (b.ltv || 0) - (a.ltv || 0));
        const total = sorted.length;

        return {
            method: 'Value Segmentation',
            segments: [
                { segment: 'Platinum', customers: sorted.slice(0, Math.floor(total * 0.1)), percentage: '10%' },
                { segment: 'Gold', customers: sorted.slice(Math.floor(total * 0.1), Math.floor(total * 0.3)), percentage: '20%' },
                { segment: 'Silver', customers: sorted.slice(Math.floor(total * 0.3), Math.floor(total * 0.6)), percentage: '30%' },
                { segment: 'Bronze', customers: sorted.slice(Math.floor(total * 0.6)), percentage: '40%' }
            ].map(s => ({ ...s, count: s.customers.length }))
        };
    }

    _lifecycleSegmentation(customers) {
        return {
            method: 'Lifecycle Segmentation',
            segments: [
                { segment: 'New', criteria: '< 30 days', count: customers.filter(c => (c.daysSinceFirst || 0) < 30).length },
                { segment: 'Active', criteria: 'Recent purchase < 60 days', count: customers.filter(c => (c.daysSincePurchase || 999) < 60).length },
                { segment: 'At Risk', criteria: 'No purchase 60-120 days', count: customers.filter(c => (c.daysSincePurchase || 0) >= 60 && (c.daysSincePurchase || 0) < 120).length },
                { segment: 'Churned', criteria: 'No purchase > 120 days', count: customers.filter(c => (c.daysSincePurchase || 0) >= 120).length }
            ]
        };
    }

    _generateInsights(metrics, data) {
        const insights = [];
        if (parseFloat(metrics.winRate) > 30) {
            insights.push('Win rate above industry average - continue current approach');
        } else if (parseFloat(metrics.winRate) < 20) {
            insights.push('Win rate below benchmark - review qualification process');
        }
        if (metrics.newLeads > 0) {
            insights.push(`${metrics.newLeads} new leads generated this period`);
        }
        return insights;
    }

    _dealBreakdown(deals) {
        return {
            byStatus: {
                open: deals.filter(d => d.status === 'open').length,
                won: deals.filter(d => d.status === 'won').length,
                lost: deals.filter(d => d.status === 'lost').length
            },
            byValue: {
                small: deals.filter(d => (d.value || 0) < 5000).length,
                medium: deals.filter(d => (d.value || 0) >= 5000 && (d.value || 0) < 25000).length,
                large: deals.filter(d => (d.value || 0) >= 25000).length
            }
        };
    }

    _activityBreakdown(activities) {
        return {
            calls: activities.filter(a => a.type === 'call').length,
            emails: activities.filter(a => a.type === 'email').length,
            meetings: activities.filter(a => a.type === 'meeting').length,
            tasks: activities.filter(a => a.type === 'task').length
        };
    }

    _calculateRelevance(automation, painPoints) {
        if (painPoints.length === 0) return 0.75;
        const keywords = automation.name.toLowerCase().split(' ');
        let matches = 0;
        for (const pain of painPoints) {
            if (keywords.some(k => pain.toLowerCase().includes(k))) matches++;
        }
        return matches / painPoints.length;
    }

    _estimateTimeSavings(automations) {
        const savings = {
            LOW: 2,
            MEDIUM: 5,
            HIGH: 10
        };
        const total = automations.reduce((sum, a) => sum + (savings[a.complexity] || 0), 0);
        return `${total} hours/week estimated`;
    }

    _coldOutreachTemplate(context) {
        return {
            subject: `${context.benefit || 'Quick question'} for ${context.company || '[Company]'}`,
            body: `Hi ${context.name || '[Name]'},

I noticed ${context.observation || '[something relevant about their company]'} and thought you might be interested in how we've helped similar companies ${context.result || 'achieve [specific result]'}.

${context.socialProof || 'Companies like [Customer] have seen [result] using our solution.'}

Would you be open to a brief call this week to explore if we could help ${context.company || '[Company]'} achieve similar results?

Best regards`,
            variables: ['name', 'company', 'observation', 'result', 'socialProof'],
            tips: ['Personalize the observation', 'Keep it under 100 words', 'Clear CTA']
        };
    }

    _followUpTemplate(context) {
        return {
            subject: `Following up - ${context.topic || 'our conversation'}`,
            body: `Hi ${context.name || '[Name]'},

I wanted to follow up on ${context.previousInteraction || 'our previous conversation'}.

${context.valueAdd || 'I came across [resource] that I thought might be helpful given [their situation].'}

Do you have time for a quick call ${context.timeframe || 'this week'}?

Best regards`,
            variables: ['name', 'previousInteraction', 'valueAdd', 'timeframe'],
            tips: ['Reference specific previous interaction', 'Provide additional value', 'Suggest specific times']
        };
    }

    _proposalTemplate(context) {
        return {
            subject: `Proposal: ${context.projectName || '[Project Name]'} - ${context.company || '[Company]'}`,
            body: `Hi ${context.name || '[Name]'},

Thank you for the opportunity to present our proposal for ${context.projectName || '[Project]'}.

Based on our discussions, I've outlined how we can help you ${context.goal || 'achieve your objectives'}:

[Proposal Summary]

The investment for this engagement is ${context.price || '[Price]'}.

I'd be happy to walk you through the details. Are you available ${context.meetingTime || 'later this week'}?

Best regards`,
            variables: ['name', 'company', 'projectName', 'goal', 'price', 'meetingTime'],
            tips: ['Attach detailed proposal', 'Summarize key points', 'Include clear next steps']
        };
    }

    _winBackTemplate(context) {
        return {
            subject: `We'd love to have you back, ${context.name || '[Name]'}`,
            body: `Hi ${context.name || '[Name]'},

It's been a while since we connected, and I wanted to reach out personally.

${context.update || 'We\'ve made significant improvements since we last spoke, including [new features/changes].'}

${context.offer || 'As a valued past customer, I\'d like to offer you [special offer] if you\'d like to give us another try.'}

Would you be open to a conversation about how we can better serve your needs?

Best regards`,
            variables: ['name', 'update', 'offer'],
            tips: ['Acknowledge the gap', 'Highlight improvements', 'Offer incentive']
        };
    }

    _meetingRequestTemplate(context) {
        return {
            subject: `Meeting Request: ${context.topic || 'Discussion'}`,
            body: `Hi ${context.name || '[Name]'},

I'd like to schedule a meeting to discuss ${context.topic || '[topic]'}.

Agenda:
${context.agenda || '- [Item 1]\n- [Item 2]\n- [Item 3]'}

Could you let me know your availability ${context.timeframe || 'next week'}? I'm flexible and can work around your schedule.

Best regards`,
            variables: ['name', 'topic', 'agenda', 'timeframe'],
            tips: ['Clear agenda', 'Propose specific times', 'Keep it brief']
        };
    }
}

module.exports = CRMSalesSkill;

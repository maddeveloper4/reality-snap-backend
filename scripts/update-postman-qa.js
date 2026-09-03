const fs = require('fs');
const path = require('path');

const collectionPath = path.join(__dirname, '..', 'Reality_Snap_Postman_Collection.json');
const docsCollectionPath = path.join(__dirname, '..', '.docs', 'Reality_Snap_v1.json');

const data = JSON.parse(fs.readFileSync(collectionPath, 'utf8'));

// 1. Add variables if missing
const vars = data.variable || [];
const varKeys = new Set(vars.map((v) => v.key));

if (!varKeys.has('questionId')) {
  vars.push({
    key: 'questionId',
    value: '650000000000000000000050',
    type: 'string',
  });
}
if (!varKeys.has('answerId')) {
  vars.push({
    key: 'answerId',
    value: '650000000000000000000051',
    type: 'string',
  });
}
data.variable = vars;

// 2. Convenience requests for Builder
const builderFolder = data.item.find((it) => it.name.includes('05. Builder'));
if (builderFolder && builderFolder.item) {
  const existingNames = new Set(builderFolder.item.map((it) => it.name));

  if (!existingNames.has('Get Builder Questions')) {
    builderFolder.item.push({
      name: 'Get Builder Questions',
      request: {
        method: 'GET',
        header: [],
        url: {
          raw: '{{baseUrl}}/builders/{{builderId}}/questions?category=possession_timeline&status=answered&page=1&limit=10',
          host: ['{{baseUrl}}'],
          path: ['builders', '{{builderId}}', 'questions'],
          query: [
            { key: 'category', value: 'possession_timeline', description: 'Category filter' },
            { key: 'status', value: 'answered', description: 'Status filter' },
            { key: 'page', value: '1', description: 'Page' },
            { key: 'limit', value: '10', description: 'Limit' },
          ],
          variable: [],
        },
        auth: { type: 'noauth' },
      },
    });
  }

  if (!existingNames.has('Ask Builder Question')) {
    builderFolder.item.push({
      name: 'Ask Builder Question',
      request: {
        method: 'POST',
        header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
        url: {
          raw: '{{baseUrl}}/builders/{{builderId}}/questions',
          host: ['{{baseUrl}}'],
          path: ['builders', '{{builderId}}', 'questions'],
          query: [],
          variable: [],
        },
        body: {
          mode: 'raw',
          raw: JSON.stringify(
            {
              title: 'When is possession expected for Tower C?',
              content:
                'Can you provide clarity on the expected delivery milestone for Tower C in Phase 2? Has RERA approved the timeline?',
              category: 'possession_timeline',
              project: '{{projectId}}',
              isPrivate: false,
              tags: ['possession', 'tower-c', 'rera'],
            },
            null,
            2
          ),
          options: { raw: { language: 'json' } },
        },
      },
    });
  }

  if (!existingNames.has('Get Builder Q&A Stats')) {
    builderFolder.item.push({
      name: 'Get Builder Q&A Stats',
      request: {
        method: 'GET',
        header: [],
        url: {
          raw: '{{baseUrl}}/builders/{{builderId}}/qa-stats',
          host: ['{{baseUrl}}'],
          path: ['builders', '{{builderId}}', 'qa-stats'],
          query: [],
          variable: [],
        },
        auth: { type: 'noauth' },
      },
    });
  }
}

// 3. Convenience requests for Agent
const agentFolder = data.item.find((it) => it.name.includes('08. Agent'));
if (agentFolder && agentFolder.item) {
  const existingNames = new Set(agentFolder.item.map((it) => it.name));

  if (!existingNames.has('Get Agent Questions')) {
    agentFolder.item.push({
      name: 'Get Agent Questions',
      request: {
        method: 'GET',
        header: [],
        url: {
          raw: '{{baseUrl}}/agents/{{agentId}}/questions?category=legal_and_documentation&page=1&limit=10',
          host: ['{{baseUrl}}'],
          path: ['agents', '{{agentId}}', 'questions'],
          query: [
            { key: 'category', value: 'legal_and_documentation', description: 'Category filter' },
            { key: 'page', value: '1', description: 'Page' },
            { key: 'limit', value: '10', description: 'Limit' },
          ],
          variable: [],
        },
        auth: { type: 'noauth' },
      },
    });
  }

  if (!existingNames.has('Ask Agent Question')) {
    agentFolder.item.push({
      name: 'Ask Agent Question',
      request: {
        method: 'POST',
        header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
        url: {
          raw: '{{baseUrl}}/agents/{{agentId}}/questions',
          host: ['{{baseUrl}}'],
          path: ['agents', '{{agentId}}', 'questions'],
          query: [],
          variable: [],
        },
        body: {
          mode: 'raw',
          raw: JSON.stringify(
            {
              title: 'What are the registration charges in Whitefield?',
              content:
                'I am purchasing a resale 3BHK flat in Whitefield. Can you outline the total government registration fees and stamp duty percentages?',
              category: 'legal_and_documentation',
              isPrivate: false,
              tags: ['stamp-duty', 'registration', 'whitefield'],
            },
            null,
            2
          ),
          options: { raw: { language: 'json' } },
        },
      },
    });
  }

  if (!existingNames.has('Get Agent Q&A Stats')) {
    agentFolder.item.push({
      name: 'Get Agent Q&A Stats',
      request: {
        method: 'GET',
        header: [],
        url: {
          raw: '{{baseUrl}}/agents/{{agentId}}/qa-stats',
          host: ['{{baseUrl}}'],
          path: ['agents', '{{agentId}}', 'qa-stats'],
          query: [],
          variable: [],
        },
        auth: { type: 'noauth' },
      },
    });
  }
}

// 4. Create dedicated folder "27. Q&A (Builder & Agent)"
let qaFolder = data.item.find((it) => it.name.includes('Q&A'));
if (!qaFolder) {
  qaFolder = {
    name: '27. Q&A (Builder & Agent)',
    description:
      'Community inquiry and advisory platform allowing prospective property seekers to ask questions to Builders and Agents, receive official verified responses, upvote helpful insights, and mark accepted solutions.',
    item: [
      {
        name: 'Get Questions List',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/questions?targetType=builder&targetId={{builderId}}&category=possession_timeline&status=answered&sortBy=recent&page=1&limit=10',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions'],
            query: [
              { key: 'targetType', value: 'builder', description: 'builder or agent' },
              { key: 'targetId', value: '{{builderId}}', description: 'Target entity ObjectId' },
              { key: 'category', value: 'possession_timeline', description: 'Category filter' },
              { key: 'status', value: 'answered', description: 'open, answered, or closed' },
              { key: 'sortBy', value: 'recent', description: 'recent, helpful, unanswered, or answers' },
              { key: 'page', value: '1', description: 'Page' },
              { key: 'limit', value: '10', description: 'Limit' },
            ],
            variable: [],
          },
          auth: { type: 'noauth' },
        },
      },
      {
        name: 'Get Question Details by ID',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}'],
            query: [],
            variable: [],
          },
          auth: { type: 'noauth' },
        },
      },
      {
        name: 'Ask Question to Builder or Agent',
        request: {
          method: 'POST',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/qa/questions',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions'],
            query: [],
            variable: [],
          },
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              {
                targetType: 'builder',
                targetId: '{{builderId}}',
                title: 'What are the monthly maintenance charges?',
                content:
                  'Could you clarify the per-sqft monthly maintenance deposit and whether clubhouse amenities are billed separately?',
                category: 'maintenance_charges',
                project: '{{projectId}}',
                isPrivate: false,
                tags: ['maintenance', 'clubhouse'],
              },
              null,
              2
            ),
            options: { raw: { language: 'json' } },
          },
        },
        event: [
          {
            listen: 'test',
            script: {
              type: 'text/javascript',
              exec: [
                'pm.test("Question created successfully", function () {',
                '    pm.expect(pm.response.code).to.be.oneOf([200, 201]);',
                '    var res = pm.response.json();',
                '    if (res.data && res.data._id) {',
                '        pm.collectionVariables.set("questionId", res.data._id);',
                '    }',
                '});',
              ],
            },
          },
        ],
      },
      {
        name: 'Update Question Details',
        request: {
          method: 'PATCH',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}'],
            query: [],
            variable: [],
          },
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              {
                title: 'What are the updated monthly maintenance charges?',
                content:
                  'Could you clarify the per-sqft monthly maintenance deposit, sinking fund charges, and whether clubhouse amenities are billed separately?',
              },
              null,
              2
            ),
            options: { raw: { language: 'json' } },
          },
        },
      },
      {
        name: 'Delete Question',
        request: {
          method: 'DELETE',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}'],
            query: [],
            variable: [],
          },
        },
      },
      {
        name: 'Toggle Helpful Upvote on Question',
        request: {
          method: 'POST',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/helpful',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'helpful'],
            query: [],
            variable: [],
          },
        },
      },
      {
        name: 'Pin Question to Profile FAQ (Target Owner)',
        request: {
          method: 'PATCH',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/pin',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'pin'],
            query: [],
            variable: [],
          },
          body: {
            mode: 'raw',
            raw: JSON.stringify({ isPinned: true }, null, 2),
            options: { raw: { language: 'json' } },
          },
        },
      },
      {
        name: 'Update Question Status (Target Owner)',
        request: {
          method: 'PATCH',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/status',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'status'],
            query: [],
            variable: [],
          },
          body: {
            mode: 'raw',
            raw: JSON.stringify({ status: 'closed' }, null, 2),
            options: { raw: { language: 'json' } },
          },
        },
      },
      {
        name: 'Report Question',
        request: {
          method: 'POST',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/report',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'report'],
            query: [],
            variable: [],
          },
          body: {
            mode: 'raw',
            raw: JSON.stringify({ reason: 'Spam or irrelevant advertising query' }, null, 2),
            options: { raw: { language: 'json' } },
          },
        },
      },
      {
        name: 'Post Answer to Question',
        request: {
          method: 'POST',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/answers',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'answers'],
            query: [],
            variable: [],
          },
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              {
                content:
                  'Maintenance charges are fixed at ₹3.50 per sqft/month for the initial 24 months post-handover. All clubhouse, swimming pool, and gym facilities are included at no additional cost.',
              },
              null,
              2
            ),
            options: { raw: { language: 'json' } },
          },
        },
        event: [
          {
            listen: 'test',
            script: {
              type: 'text/javascript',
              exec: [
                'pm.test("Answer submitted successfully", function () {',
                '    pm.expect(pm.response.code).to.be.oneOf([200, 201]);',
                '    var res = pm.response.json();',
                '    if (res.data && res.data._id) {',
                '        pm.collectionVariables.set("answerId", res.data._id);',
                '    }',
                '});',
              ],
            },
          },
        ],
      },
      {
        name: 'Update Answer',
        request: {
          method: 'PATCH',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/answers/{{answerId}}',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'answers', '{{answerId}}'],
            query: [],
            variable: [],
          },
          body: {
            mode: 'raw',
            raw: JSON.stringify(
              {
                content:
                  'Updated answer: Maintenance charges are fixed at ₹3.50 per sqft/month for the initial 24 months post-handover with zero extra clubhouse surcharge.',
              },
              null,
              2
            ),
            options: { raw: { language: 'json' } },
          },
        },
      },
      {
        name: 'Delete Answer',
        request: {
          method: 'DELETE',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/answers/{{answerId}}',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'answers', '{{answerId}}'],
            query: [],
            variable: [],
          },
        },
      },
      {
        name: 'Toggle Helpful Upvote on Answer',
        request: {
          method: 'POST',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/answers/{{answerId}}/helpful',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'answers', '{{answerId}}', 'helpful'],
            query: [],
            variable: [],
          },
        },
      },
      {
        name: 'Mark Answer as Accepted (Asker Only)',
        request: {
          method: 'POST',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/answers/{{answerId}}/accept',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'answers', '{{answerId}}', 'accept'],
            query: [],
            variable: [],
          },
        },
      },
      {
        name: 'Report Answer',
        request: {
          method: 'POST',
          header: [{ key: 'Content-Type', value: 'application/json', type: 'text' }],
          url: {
            raw: '{{baseUrl}}/qa/questions/{{questionId}}/answers/{{answerId}}/report',
            host: ['{{baseUrl}}'],
            path: ['qa', 'questions', '{{questionId}}', 'answers', '{{answerId}}', 'report'],
            query: [],
            variable: [],
          },
          body: {
            mode: 'raw',
            raw: JSON.stringify({ reason: 'Offensive or abusive language' }, null, 2),
            options: { raw: { language: 'json' } },
          },
        },
      },
      {
        name: 'Get Q&A Stats for Builder',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/stats/builder/{{builderId}}',
            host: ['{{baseUrl}}'],
            path: ['qa', 'stats', 'builder', '{{builderId}}'],
            query: [],
            variable: [],
          },
          auth: { type: 'noauth' },
        },
      },
      {
        name: 'Get Q&A Stats for Agent',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/stats/agent/{{agentId}}',
            host: ['{{baseUrl}}'],
            path: ['qa', 'stats', 'agent', '{{agentId}}'],
            query: [],
            variable: [],
          },
          auth: { type: 'noauth' },
        },
      },
      {
        name: 'Get My Submitted Questions',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/my-questions?page=1&limit=10',
            host: ['{{baseUrl}}'],
            path: ['qa', 'my-questions'],
            query: [
              { key: 'page', value: '1', description: 'Page' },
              { key: 'limit', value: '10', description: 'Limit' },
            ],
            variable: [],
          },
        },
      },
      {
        name: 'Get My Assigned Questions (Builder or Agent)',
        request: {
          method: 'GET',
          header: [],
          url: {
            raw: '{{baseUrl}}/qa/my-assigned?page=1&limit=10',
            host: ['{{baseUrl}}'],
            path: ['qa', 'my-assigned'],
            query: [
              { key: 'page', value: '1', description: 'Page' },
              { key: 'limit', value: '10', description: 'Limit' },
            ],
            variable: [],
          },
        },
      },
    ],
  };

  data.item.push(qaFolder);
}

// 5. Update collection description
data.info.description =
  'Industry-level Postman collection covering 100% of all API endpoints for Reality Snap property platform, module-wise numbered from 01 to 27. Includes pre-request scripts, automated token persistence test scripts, complete query parameters, path variables, and sample JSON payloads matching Zod validation schemas.';

const outputJson = JSON.stringify(data, null, 2);
fs.writeFileSync(collectionPath, outputJson, 'utf8');
fs.writeFileSync(docsCollectionPath, outputJson, 'utf8');

console.log('Successfully updated Postman collections with QA module and convenience endpoints!');

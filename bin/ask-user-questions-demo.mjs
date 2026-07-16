import { AskUserQuestionsTool } from '../src/ask-user-questions-tool.mjs';

/**
 * Demo script for AskUserQuestionsTool.
 * @example
 * node ./bin/ask-user-questions-demo.mjs
 */
const runDemo = async () => {
  console.log('[AskUserQuestionsDemo] Starting demo');

  const tool = new AskUserQuestionsTool();
  const answers = await tool.ask([
    {
      id: 'name',
      message: 'What name should we use for the report?',
      type: 'text',
      defaultValue: 'daily-summary'
    },
    {
      id: 'includeTotals',
      message: 'Include totals section?',
      type: 'confirm',
      defaultValue: true
    },
    {
      id: 'format',
      message: 'Choose an output format',
      type: 'select',
      defaultValue: 'markdown',
      choices: [
        { label: 'Markdown', value: 'markdown' },
        { label: 'JSON', value: 'json' },
        { label: 'Plain text', value: 'text' }
      ],
      validate: (value) => {
        if (typeof value === 'string' && value.length > 0) {
          return true;
        }
        return 'Format selection is required.';
      }
    }
  ]);

  console.log('[AskUserQuestionsDemo] Answers received:', answers);
};

await runDemo();

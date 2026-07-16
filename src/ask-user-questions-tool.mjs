import readline from 'readline';

/**
 * @typedef {import('./types/ask-user-questions-tool').AskUserQuestionsOptions} AskUserQuestionsOptions
 * @typedef {import('./types/ask-user-questions-tool').AskUserQuestionsAnswer} AskUserQuestionsAnswer
 * @typedef {import('./types/ask-user-questions-tool').Question} Question
 */

/**
 * Ask users a sequence of questions in the terminal with validation and defaults.
 * @example
 * const tool = new AskUserQuestionsTool();
 * const answers = await tool.ask([
 *   { id: 'name', message: 'What is your name?', type: 'text', defaultValue: 'Ada' },
 *   { id: 'confirm', message: 'Continue?', type: 'confirm', defaultValue: true },
 *   {
 *     id: 'color',
 *     message: 'Pick a color',
 *     type: 'select',
 *     defaultValue: 'blue',
 *     choices: [
 *       { label: 'Blue', value: 'blue' },
 *       { label: 'Green', value: 'green' }
 *     ]
 *   }
 * ]);
 * console.log(answers);
 */
const AskUserQuestionsTool = class {
  /**
   * @param {AskUserQuestionsOptions} [options]
   */
  constructor(options = {}) {
    this.input = options.input ?? process.stdin;
    this.output = options.output ?? process.stdout;
    this.logger = options.logger ?? console;
  }

  /**
   * @param {Question[]} questions
   * @returns {Promise<AskUserQuestionsAnswer>}
   */
  async ask(questions) {
    const safeQuestions = Array.isArray(questions) ? questions : [];
    this.logger.log(`[AskUserQuestionsTool] Starting ${safeQuestions.length} questions`);

    const rl = readline.createInterface({
      input: this.input,
      output: this.output
    });

    const answers = {};

    try {
      for (const question of safeQuestions) {
        answers[question.id] = await this.askOne(rl, question);
      }
    } finally {
      rl.close();
      this.logger.log('[AskUserQuestionsTool] Completed questions');
    }

    return answers;
  }

  /**
   * @param {readline.Interface} rl
   * @param {Question} question
   * @returns {Promise<string | boolean>}
   */
  async askOne(rl, question) {
    const type = question.type ?? 'text';
    this.logger.log(`[AskUserQuestionsTool] Asking: ${question.message} (type: ${type})`);

    switch (type) {
      case 'confirm':
        return await this.askConfirm(rl, question);
      case 'select':
        return await this.askSelect(rl, question);
      case 'text':
      default:
        return await this.askText(rl, question);
    }
  }

  /**
   * @param {readline.Interface} rl
   * @param {Question} question
   * @returns {Promise<string>}
   */
  async askText(rl, question) {
    const defaultValue = typeof question.defaultValue === 'string' ? question.defaultValue : '';
    const prompt = `${question.message}${defaultValue ? ` (default: ${defaultValue})` : ''}: `;

    while (true) {
      const response = await this.askLine(rl, prompt);
      const value = response.trim() || defaultValue;
      const validation = await this.validateAnswer(question, value);
      if (validation === true) {
        return value;
      }
      this.logger.log(`[AskUserQuestionsTool] ${validation}`);
    }
  }

  /**
   * @param {readline.Interface} rl
   * @param {Question} question
   * @returns {Promise<boolean>}
   */
  async askConfirm(rl, question) {
    const defaultValue = typeof question.defaultValue === 'boolean' ? question.defaultValue : undefined;
    const hint = defaultValue === undefined ? '[y/n]' : defaultValue ? '[Y/n]' : '[y/N]';
    const prompt = `${question.message} ${hint}: `;

    while (true) {
      const response = (await this.askLine(rl, prompt)).trim().toLowerCase();
      const resolved = this.parseConfirm(response, defaultValue);
      if (resolved !== undefined) {
        const validation = await this.validateAnswer(question, resolved);
        if (validation === true) {
          return resolved;
        }
        this.logger.log(`[AskUserQuestionsTool] ${validation}`);
      } else {
        this.logger.log('[AskUserQuestionsTool] Please enter y or n.');
      }
    }
  }

  /**
   * @param {readline.Interface} rl
   * @param {Question} question
   * @returns {Promise<string>}
   */
  async askSelect(rl, question) {
    const choices = Array.isArray(question.choices) ? question.choices : [];
    const defaultValue = typeof question.defaultValue === 'string' ? question.defaultValue : '';
    const choiceLines = choices.map((choice, index) => {
      return `  ${index + 1}) ${choice.label} (${choice.value})`;
    });
    const defaultHint = defaultValue ? ` (default: ${defaultValue})` : '';
    const prompt = `${question.message}${defaultHint}\n${choiceLines.join('\n')}\nSelect an option: `;

    while (true) {
      const response = (await this.askLine(rl, prompt)).trim();
      const resolved = this.resolveSelectChoice(response, choices, defaultValue);
      if (resolved) {
        const validation = await this.validateAnswer(question, resolved);
        if (validation === true) {
          return resolved;
        }
        this.logger.log(`[AskUserQuestionsTool] ${validation}`);
      } else {
        this.logger.log('[AskUserQuestionsTool] Please choose a valid option.');
      }
    }
  }

  /**
   * @param {readline.Interface} rl
   * @param {string} prompt
   * @returns {Promise<string>}
   */
  async askLine(rl, prompt) {
    return new Promise((resolve) => {
      rl.question(prompt, resolve);
    });
  }

  /**
   * @param {Question} question
   * @param {string | boolean} value
   * @returns {Promise<true | string>}
   */
  async validateAnswer(question, value) {
    if (typeof question.validate !== 'function') {
      return true;
    }
    const result = await question.validate(value);
    return result === true ? true : result || 'Please enter a valid value.';
  }

  /**
   * @param {string} response
   * @param {boolean | undefined} fallback
   * @returns {boolean | undefined}
   */
  parseConfirm(response, fallback) {
    if (!response && fallback !== undefined) {
      return fallback;
    }
    if (['y', 'yes'].includes(response)) {
      return true;
    }
    if (['n', 'no'].includes(response)) {
      return false;
    }
    return undefined;
  }

  /**
   * @param {string} response
   * @param {{ label: string, value: string }[]} choices
   * @param {string} fallback
   * @returns {string | undefined}
   */
  resolveSelectChoice(response, choices, fallback) {
    if (!response && fallback) {
      return choices.find((choice) => choice.value === fallback)?.value;
    }

    const numeric = Number(response);
    if (!Number.isNaN(numeric) && Number.isInteger(numeric)) {
      const choice = choices[numeric - 1];
      return choice?.value;
    }

    return choices.find((choice) => choice.value === response)?.value;
  }
};

export { AskUserQuestionsTool };

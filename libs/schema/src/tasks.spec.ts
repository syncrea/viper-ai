import { findCycles, parseTasks, validateTaskDag } from './tasks';

describe('parseTasks', () => {
  it('parses a minimal task', () => {
    const result = parseTasks('- [ ] **T1.1.1**: hello', 'plan.md');
    expect(result.errors).toEqual([]);
    expect(result.tasks).toHaveLength(1);
    expect(result.tasks[0].id).toBe('T1.1.1');
    expect(result.tasks[0].title).toBe('hello');
    expect(result.tasks[0].done).toBe(false);
    expect(result.tasks[0].depends).toEqual([]);
  });

  it('parses done state', () => {
    const result = parseTasks('- [x] **T1.1.1**: done', 'plan.md');
    expect(result.tasks[0].done).toBe(true);
  });

  it('parses in-progress state from execution status', () => {
    const result = parseTasks('- [~] **T1.1.1**: working', 'execution.md');
    expect(result.tasks[0].done).toBe(false);
  });

  it('ignores non-task lines', () => {
    const result = parseTasks(
      'preamble\n\n- [ ] **T1.1.1**: hi\n\nmore text\n',
      'plan.md',
    );
    expect(result.tasks).toHaveLength(1);
  });

  it('reports line numbers with offset', () => {
    const result = parseTasks('\n\n- [ ] **T1.1.1**: hi', 'plan.md', 10);
    expect(result.tasks[0].line).toBe(13);
  });

  it('reports unknown meta keys', () => {
    const result = parseTasks('- [ ] **T1.1.1**: hi — foo:bar', 'plan.md');
    expect(result.errors[0].code).toBe('TASK_PARSE');
  });
});

describe('findCycles', () => {
  it('finds nothing in an acyclic graph', () => {
    const tasks = [
      { id: 'A', title: '', done: false, depends: [], tags: [], line: 1 },
      { id: 'B', title: '', done: false, depends: ['A'], tags: [], line: 2 },
      {
        id: 'C',
        title: '',
        done: false,
        depends: ['A', 'B'],
        tags: [],
        line: 3,
      },
    ];
    expect(findCycles(tasks)).toEqual([]);
  });

  it('finds a simple two-node cycle', () => {
    const tasks = [
      { id: 'A', title: '', done: false, depends: ['B'], tags: [], line: 1 },
      { id: 'B', title: '', done: false, depends: ['A'], tags: [], line: 2 },
    ];
    expect(findCycles(tasks)).toHaveLength(1);
  });

  it('finds a self-loop', () => {
    const tasks = [
      { id: 'A', title: '', done: false, depends: ['A'], tags: [], line: 1 },
    ];
    expect(findCycles(tasks)).toHaveLength(1);
  });

  it('finds deep cycles', () => {
    const tasks = [
      { id: 'A', title: '', done: false, depends: ['B'], tags: [], line: 1 },
      { id: 'B', title: '', done: false, depends: ['C'], tags: [], line: 2 },
      { id: 'C', title: '', done: false, depends: ['D'], tags: [], line: 3 },
      { id: 'D', title: '', done: false, depends: ['A'], tags: [], line: 4 },
    ];
    expect(findCycles(tasks)).toHaveLength(1);
    expect(findCycles(tasks)[0]).toHaveLength(4);
  });
});

describe('validateTaskDag', () => {
  it('flags unknown dependency targets', () => {
    const tasks = [
      { id: 'A', title: '', done: false, depends: ['X'], tags: [], line: 1 },
    ];
    const errors = validateTaskDag(tasks, 'plan.md');
    expect(errors[0].code).toBe('TASK_PARSE');
    expect(errors[0].message).toMatch(/X/);
  });
});

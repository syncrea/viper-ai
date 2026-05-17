export type ValidationCode =
  | 'FRONTMATTER_INVALID'
  | 'FRONTMATTER_MISSING'
  | 'SECTION_MISSING'
  | 'SECTION_EMPTY'
  | 'UPSTREAM_NOT_FOUND'
  | 'UPSTREAM_INCOMPLETE'
  | 'TASK_PARSE'
  | 'TASK_DAG_CYCLE'
  | 'TASK_ID_DUP'
  | 'PHASE_DIR_MISMATCH'
  | 'SCHEMA_VERSION_UNKNOWN';

export interface ValidationRange {
  line: number;
  col: number;
}

export interface ValidationIssue {
  code: ValidationCode;
  path: string;
  message: string;
  range?: ValidationRange;
  hint?: string;
}

export type ValidationError = ValidationIssue;
export type ValidationWarning = ValidationIssue;

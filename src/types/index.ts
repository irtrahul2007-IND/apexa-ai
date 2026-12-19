export type ThemeMode = 'apexa-dark' | 'apple-alabaster' | 'gta-6-vice';

export interface Profile {
  id: string;
  full_name: string | null;
  email: string | null;
  college_year: number;
  branch: string | null;
  roll_no: string | null;
  role: 'student' | 'admin';
  is_founding_scholar: boolean;
  study_streak: number;
  created_at: string;
}

export interface SiteBranding {
  id: number;
  app_name: string;
  tagline: string;
  logo_url: string | null;
  gta_bg_url: string | null;
  announcement_ticker: string;
  updated_at?: string;
}

export interface Subject {
  id: string;
  year: number;
  name: string;
  code: string;
  icon_url: string | null;
  created_at?: string;
}

export type MaterialType = 'notes' | 'worksheet' | 'pyq' | 'cheatsheet';
export type MaterialStatus = 'pending' | 'approved' | 'rejected';

export interface StudyMaterial {
  id: string;
  subject_id: string;
  unit_number: number;
  title: string;
  material_type: MaterialType;
  file_url: string | null;
  external_drive_url: string | null;
  extracted_text: string | null;
  is_high_weightage: boolean;
  status: MaterialStatus;
  contributed_by: string | null;
  created_at: string;
  contributor?: { full_name: string | null } | null;
}

export interface SkillFile {
  id: string;
  owner_id: string | null;
  title: string;
  markdown_rules: string;
  is_official: boolean;
  created_at: string;
}

export interface StudentProgress {
  id: string;
  user_id: string;
  material_id: string;
  completed: boolean;
  updated_at: string;
}

export interface SavedBookmark {
  id: string;
  user_id: string;
  subject_id: string | null;
  question: string;
  ai_answer: string;
  next_review_at: string;
  created_at: string;
}

export interface DoubtWallItem {
  id: string;
  subject_id: string;
  author_id: string | null;
  question: string;
  ai_answer: string;
  upvotes_count: number;
  created_at: string;
  author?: { full_name: string | null } | null;
}

export interface FeedbackItem {
  id: string;
  user_id: string | null;
  type: 'suggestion' | 'bug';
  category: string | null;
  message: string;
  screenshot_url: string | null;
  status: 'new' | 'in_progress' | 'resolved';
  created_at: string;
}

export interface AiQueryLog {
  id: string;
  subject_id: string | null;
  topic_query: string;
  had_matching_notes: boolean;
  created_at: string;
}

export type AgentRole = 'doubt-solver' | 'pyq-predictor' | 'viva-examiner' | 'quick-revision';

export interface Skill {
  skill_id: string;
  name: string;
  category: string;
  description: string;
  version: string;
  model_preference: string;
  default_params: Record<string, any>;
  input_schema: Record<string, any>;
  output_schema: Record<string, any>;
  system_prompt: string;
  user_prompt_template: string;
  output_type: string;
}

export interface Asset {
  id: string;
  owner_id: string;
  title: string;
  asset_type: "text" | "image" | "audio" | "video" | "file";
  source: "uploaded" | "ai_generated" | "imported";
  content: string | null;
  file_url: string | null;
  tags: string[];
  extra_metadata: Record<string, any>;
  version: number;
  parent_asset_id: string | null;
  is_public: boolean;
  created_at: string;
  updated_at: string;
}

export interface AITask {
  id: string;
  skill_id: string | null;
  model: string;
  status: "pending" | "processing" | "completed" | "failed";
  output_asset_id: string | null;
  tokens_input: number | null;
  tokens_output: number | null;
  duration_ms: number | null;
  error_message: string | null;
  created_at: string;
  completed_at: string | null;
}

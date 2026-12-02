export type DocGroupId = "wifi" | "sk" | "kt" | "lg" | "custom";

export interface DocSection {
  id: string;
  label: string;
  out?: string;
}

export interface DocField {
  key: string;
  label: string;
  placeholder: string;
  default?: string;
  section?: string;
  line?: string;
  options?: string[];
  hidden?: boolean;
  editable?: boolean;
}

export interface DocTemplate {
  id: string;
  name: string;
  group: DocGroupId;
  note?: string;
  header?: string;
  footer?: string;
  sections?: DocSection[];
  fields: DocField[];
  isCustom?: boolean;
}

export interface DocValues {
  [templateId: string]: {
    [fieldKey: string]: string;
  };
}

export interface DocUiState {
  group?: DocGroupId;
  templateId?: string;
}

export interface DocGroup {
  id: DocGroupId;
  label: string;
  hint: string;
}

export const DOC_GROUPS: DocGroup[] = [
  { id: "wifi", label: "Hồ sơ Wifi", hint: "Đăng ký internet" },
  { id: "sk", label: "SIM SK", hint: "1703 / 개통요청" },
  { id: "kt", label: "SIM KT", hint: "중고KT 개통" },
  { id: "lg", label: "SIM LG", hint: "LG 접수양식" },
  { id: "custom", label: "Mẫu của tôi", hint: "Mẫu tự tạo" },
];

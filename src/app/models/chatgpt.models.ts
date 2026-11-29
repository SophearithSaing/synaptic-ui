export interface ChatGptConnection {
  linked: boolean;
  model: string | null;
}

export interface ChatGptLink {
  url: string;
}

export interface ChatGptUnlink {
  revoked: boolean;
}

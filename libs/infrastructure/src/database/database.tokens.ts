export const DATABASE_CONFIG = 'DATABASE_CONFIG';

export interface DatabaseConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
}

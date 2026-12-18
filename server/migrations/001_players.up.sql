CREATE TABLE IF NOT EXISTS adventure_players (
  id BIGINT NOT NULL AUTO_INCREMENT COMMENT '玩家编号',
  username VARCHAR(24) NOT NULL COMMENT '玩家登录名',
  password_hash VARCHAR(200) NOT NULL COMMENT '加盐口令摘要',
  version BIGINT NOT NULL DEFAULT 0 COMMENT '当前服务端存档版本',
  state JSON NOT NULL COMMENT '当前章节场景、队伍、任务与完整战斗快照',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '账号创建时间',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '账号及存档更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_username (username)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci COMMENT='冒险玩家与最新存档';

CREATE TABLE IF NOT EXISTS adventure_sessions (
  id BIGINT NOT NULL AUTO_INCREMENT COMMENT '会话编号',
  token_hash VARCHAR(64) NOT NULL COMMENT '登录令牌摘要',
  player_id BIGINT NOT NULL COMMENT '玩家编号',
  expires_at TIMESTAMP NOT NULL COMMENT '会话过期时间',
  expires_at_ms BIGINT NOT NULL COMMENT '会话过期毫秒时间戳',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '登录时间',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '会话更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_token_hash (token_hash),
  KEY idx_expiry (expires_at_ms),
  CONSTRAINT fk_session_player FOREIGN KEY (player_id) REFERENCES adventure_players (id) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci COMMENT='冒险登录会话';

CREATE TABLE IF NOT EXISTS adventure_action_logs (
  id BIGINT NOT NULL AUTO_INCREMENT COMMENT '操作编号',
  player_id BIGINT NOT NULL COMMENT '玩家编号',
  request_id VARCHAR(96) NOT NULL COMMENT '客户端幂等请求号',
  input_hash VARCHAR(64) NOT NULL COMMENT '版本与操作内容摘要',
  version BIGINT NOT NULL COMMENT '操作成功后的存档版本',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '记录创建时间',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '记录更新时间',
  PRIMARY KEY (id),
  UNIQUE KEY uk_player_request (player_id, request_id),
  CONSTRAINT fk_action_player FOREIGN KEY (player_id) REFERENCES adventure_players (id) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci COMMENT='玩家操作结算去重日志';

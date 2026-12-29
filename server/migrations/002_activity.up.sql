CREATE TABLE IF NOT EXISTS adventure_activity_configs (
  id BIGINT NOT NULL COMMENT '采集配置编号，固定为一',
  started_at_ms BIGINT NOT NULL COMMENT '首次启用采集的毫秒时间戳',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '配置创建时间',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '配置更新时间',
  PRIMARY KEY (id)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci COMMENT='冒险活跃数据采集范围';

INSERT INTO adventure_activity_configs (id, started_at_ms)
VALUES (1, FLOOR(UNIX_TIMESTAMP(CURRENT_TIMESTAMP(3)) * 1000))
ON DUPLICATE KEY UPDATE id=1;

CREATE TABLE IF NOT EXISTS adventure_activity_cache (
  session_id BIGINT NOT NULL COMMENT '玩家会话编号',
  stream_id VARCHAR(32) NOT NULL COMMENT '服务端分配的单次连续游玩编号',
  started_at_ms BIGINT NOT NULL COMMENT '本段游玩起始毫秒时间戳',
  through_at_ms BIGINT NOT NULL COMMENT '本段已确认到的毫秒时间戳',
  elapsed_ms BIGINT NOT NULL COMMENT '客户端已上报的累计游玩毫秒数，用于去重',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '缓存创建时间',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '缓存更新时间',
  PRIMARY KEY (session_id, stream_id),
  CONSTRAINT fk_activity_session FOREIGN KEY (session_id) REFERENCES adventure_sessions (id) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci COMMENT='冒险有效游玩心跳进度';

CREATE TABLE IF NOT EXISTS adventure_activity_snapshots (
  player_id BIGINT NOT NULL COMMENT '玩家编号',
  day_at_ms BIGINT NOT NULL COMMENT '所属北京时间自然日零点毫秒时间戳',
  started_at_ms BIGINT NOT NULL COMMENT '已确认游玩区间起始毫秒时间戳',
  ended_at_ms BIGINT NOT NULL COMMENT '已确认游玩区间结束毫秒时间戳，不含该时刻',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP COMMENT '区间创建时间',
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP COMMENT '区间更新时间',
  PRIMARY KEY (player_id, ended_at_ms),
  KEY idx_day (day_at_ms),
  CONSTRAINT fk_activity_player FOREIGN KEY (player_id) REFERENCES adventure_players (id) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci COMMENT='冒险按日合并的有效游玩区间';

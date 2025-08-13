-- 创建分享转存任务表
CREATE TABLE IF NOT EXISTS share_transfer_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tenant_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    task_id TEXT NOT NULL UNIQUE,
    status TEXT DEFAULT 'pending',
    title TEXT NOT NULL,
    description TEXT,
    share_url TEXT NOT NULL,
    driver_type TEXT NOT NULL,
    target_req_path TEXT NOT NULL,
    target_path TEXT NOT NULL,
    target_dir_id TEXT NOT NULL,
    progress INTEGER DEFAULT 0,
    message TEXT,
    error_msg TEXT,
    total_files INTEGER DEFAULT 0,
    transferred_files INTEGER DEFAULT 0,
    failed_files INTEGER DEFAULT 0,
    total_size INTEGER DEFAULT 0,
    transferred_size INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建批量转存任务表
CREATE TABLE IF NOT EXISTS batch_transfer_tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    tenant_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    batch_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    total_tasks INTEGER DEFAULT 0,
    completed_tasks INTEGER DEFAULT 0,
    failed_tasks INTEGER DEFAULT 0,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_share_transfer_tasks_tenant_user ON share_transfer_tasks(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_share_transfer_tasks_status ON share_transfer_tasks(status);
CREATE INDEX IF NOT EXISTS idx_share_transfer_tasks_task_id ON share_transfer_tasks(task_id);
CREATE INDEX IF NOT EXISTS idx_share_transfer_tasks_created_at ON share_transfer_tasks(created_at);
CREATE INDEX IF NOT EXISTS idx_share_transfer_tasks_user_status ON share_transfer_tasks(user_id, status);

CREATE INDEX IF NOT EXISTS idx_batch_transfer_tasks_tenant_user ON batch_transfer_tasks(tenant_id, user_id);
CREATE INDEX IF NOT EXISTS idx_batch_transfer_tasks_batch_id ON batch_transfer_tasks(batch_id);
CREATE INDEX IF NOT EXISTS idx_batch_transfer_tasks_status ON batch_transfer_tasks(status);

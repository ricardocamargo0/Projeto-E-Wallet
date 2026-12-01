/* ANOTAÇÃO DO PROJETO
 * MIGRAÇÃO 003: adiciona estruturas e regras relacionadas à auditoria e à integridade das informações financeiras.
 * Consulte README.md e docs/ para entender a arquitetura e o fluxo completo.
 */

export const version = 3;
export const name = 'financial_audit_integrity';

export function up(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE INDEX IF NOT EXISTS idx_audit_logs_user_created
      ON audit_logs(user_id, created_at DESC, id DESC);

    CREATE TRIGGER IF NOT EXISTS audit_transaction_insert
    AFTER INSERT ON transactions
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (
        NEW.user_id,
        'transaction.created',
        'transaction',
        CAST(NEW.id AS TEXT),
        json_object(
          'type', NEW.type,
          'amountCents', NEW.amount_cents,
          'description', NEW.description,
          'category', NEW.category,
          'occurredAt', NEW.occurred_at
        )
      );
    END;

    CREATE TRIGGER IF NOT EXISTS audit_recurring_insert
    AFTER INSERT ON recurring_expenses
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (NEW.user_id, 'recurring.created', 'recurring', CAST(NEW.id AS TEXT),
        json_object('description', NEW.description, 'amountCents', NEW.amount_cents, 'category', NEW.category));
    END;

    CREATE TRIGGER IF NOT EXISTS audit_recurring_update
    AFTER UPDATE OF active ON recurring_expenses
    WHEN OLD.active <> NEW.active
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (NEW.user_id, CASE WHEN NEW.active = 1 THEN 'recurring.activated' ELSE 'recurring.paused' END,
        'recurring', CAST(NEW.id AS TEXT), json_object('description', NEW.description));
    END;

    CREATE TRIGGER IF NOT EXISTS audit_recurring_delete
    AFTER DELETE ON recurring_expenses
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (OLD.user_id, 'recurring.deleted', 'recurring', CAST(OLD.id AS TEXT),
        json_object('description', OLD.description));
    END;

    CREATE TRIGGER IF NOT EXISTS audit_budget_insert
    AFTER INSERT ON budgets
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (NEW.user_id, 'budget.saved', 'budget', CAST(NEW.id AS TEXT),
        json_object('category', NEW.category, 'limitCents', NEW.limit_cents, 'month', NEW.month));
    END;

    CREATE TRIGGER IF NOT EXISTS audit_budget_update
    AFTER UPDATE OF limit_cents ON budgets
    WHEN OLD.limit_cents <> NEW.limit_cents
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (NEW.user_id, 'budget.updated', 'budget', CAST(NEW.id AS TEXT),
        json_object('category', NEW.category, 'limitCents', NEW.limit_cents, 'month', NEW.month));
    END;

    CREATE TRIGGER IF NOT EXISTS audit_budget_delete
    AFTER DELETE ON budgets
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (OLD.user_id, 'budget.deleted', 'budget', CAST(OLD.id AS TEXT),
        json_object('category', OLD.category, 'month', OLD.month));
    END;

    CREATE TRIGGER IF NOT EXISTS audit_goal_insert
    AFTER INSERT ON savings_goals
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (NEW.user_id, 'goal.created', 'goal', CAST(NEW.id AS TEXT),
        json_object('name', NEW.name, 'targetCents', NEW.target_cents));
    END;

    CREATE TRIGGER IF NOT EXISTS audit_goal_contribution
    AFTER UPDATE OF saved_cents ON savings_goals
    WHEN NEW.saved_cents > OLD.saved_cents
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (NEW.user_id, 'goal.contribution', 'goal', CAST(NEW.id AS TEXT),
        json_object('name', NEW.name, 'addedCents', NEW.saved_cents - OLD.saved_cents, 'savedCents', NEW.saved_cents));
    END;

    CREATE TRIGGER IF NOT EXISTS audit_goal_delete
    AFTER DELETE ON savings_goals
    BEGIN
      INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details_json)
      VALUES (OLD.user_id, 'goal.deleted', 'goal', CAST(OLD.id AS TEXT),
        json_object('name', OLD.name, 'savedCents', OLD.saved_cents));
    END;

    CREATE TRIGGER IF NOT EXISTS audit_user_cleanup
    AFTER DELETE ON users
    BEGIN
      DELETE FROM audit_logs WHERE user_id = OLD.id;
    END;
  `);
}

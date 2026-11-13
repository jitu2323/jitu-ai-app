const COMMENT_MODERATION_TASKS = new Set([
  "MANAGE",
  "MODERATE",
  "MODERATE_COMMUNITY",
  "PROFILE_PLUS_FULL_CONTROL",
  "PROFILE_PLUS_MANAGE",
  "PROFILE_PLUS_MODERATE",
  "PROFILE_PLUS_MODERATE_DELEGATE_COMMUNITY",
]);

const MESSAGING_TASKS = new Set([
  "MANAGE",
  "MESSAGING",
  "PAGES_MESSAGING",
  "PAGES_MESSAGING_SUBSCRIPTIONS",
  "PROFILE_PLUS_FULL_CONTROL",
  "PROFILE_PLUS_MANAGE",
  "PROFILE_PLUS_MESSAGING",
]);

export function canPerformFacebookAction(action: string, tasks: unknown) {
  if (!Array.isArray(tasks) || !tasks.every((task) => typeof task === "string")) return false;
  const allowedTasks = action === "send_message" ? MESSAGING_TASKS : COMMENT_MODERATION_TASKS;
  return tasks.some((task) => allowedTasks.has(task));
}

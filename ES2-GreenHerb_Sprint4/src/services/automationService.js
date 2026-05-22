/**
 * Decide se uma ação é executada (Automático) ou sugerida (Manual)
 */
function decideAction(rule, latestMeasurement) {
  const ruleActive = rule.active;
  const isAutomatic = rule.mode === 'Automático';
  const hasMeasurement = !!latestMeasurement;

  if (!isAutomatic) return { shouldExecute: false, reason: 'Modo Manual' };
  if (!ruleActive) return { shouldExecute: false, reason: 'Regra inativa' };
  if (!hasMeasurement) return { shouldExecute: false, reason: 'Sem medição' };

  return { shouldExecute: true, reason: 'Modo Automático' };
}

module.exports = {
  decideAction
};

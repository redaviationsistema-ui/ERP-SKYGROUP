import { isNavigationFailure, NavigationFailureType } from 'vue-router'

export async function navegarEnMenu(evento, navegar, alNavegar) {
  if (evento.defaultPrevented) return
  const navegacion = navegar(evento)
  if (!evento.defaultPrevented) return
  const fallo = await navegacion
  if (!fallo || isNavigationFailure(fallo, NavigationFailureType.duplicated)) alNavegar()
}

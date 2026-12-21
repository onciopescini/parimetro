// /api/newsletter/*: iscrizione con doppia conferma, disiscrizione e invio delle note mensili.
import type { Ambiente } from "../../../lib/account/api";
import { routeNewsletter } from "../../../lib/newsletter";

export const onRequest = ({ request, env }: { request: Request; env: Ambiente }) => routeNewsletter(request, env);

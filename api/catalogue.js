import { forward } from "../server/vercel.js";

export default {
	fetch(request) {
		return forward(request, "/api/catalogue");
	},
};

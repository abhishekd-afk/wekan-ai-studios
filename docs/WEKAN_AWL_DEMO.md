# WeKan × AWL demo

Open the [launcher](http://127.0.0.1:5173/). Choose **Open AWL workspace** for the journey from client context, or one of the phase links to resume. Each link has its own saved demo state. The **Demo** menu resets only the selected scenario.

| Start | Walk through |
| --- | --- |
| [WeKan sign-in](http://127.0.0.1:5173/#/signup/signin) | Fill demo data, sign in, confirm the provisioned WeKan agency and finish your profile. |
| [AWL client workspace](http://127.0.0.1:5173/#/awl/clients/c_awl) | Start **Find an AI opportunity**. Review what AWL already offers through AWLi. Try answering that AWLi handles the need effectively. Return to the question and use the labelled sample answers to explore the alternative pilot. |
| [AWL proposal](http://127.0.0.1:5173/#/awl-proposal/clients/c_awl/o/p_awl/proposal/overview) | Review the service enquiry experience, evidence and the $1,500 / $4,000 illustrative quote. Preview the assistant, play the storyboard, and open the client view from the editable deck. |
| [Client decision](http://127.0.0.1:5173/#/awl-decision/clients/c_awl/o/p_awl/agreement/response) | Try a change request or conditional approval, then prepare the illustrative agreement. Review the version and recording of acceptance. |
| [Implementation](http://127.0.0.1:5173/#/awl-delivery/clients/c_awl/o/p_awl/build/setup) | Reuse the recommended template or choose custom implementation. Review tasks and responsibilities, test, then record demo acceptance. Try the simulated deployment and verification failures before going live. |
| [Ongoing service](http://127.0.0.1:5173/#/awl-live/clients/c_awl/o/p_awl/maintain/health) | Review operating costs, health, tests and earlier records. The seeded release is simulated. |

WeKan’s applied-AI and production engineering positioning, AWL’s public services, and AWLi’s service-request link were checked on their official sites. AWL lists a legal network across the Dominican Republic and Colombia and describes client intake, service proposal and assignment. Public facts establish the starting point. AWL’s performance, demand, project approval, figures and signatures are fictional for the demo. [WeKan](https://www.wekan.ai/), [AWL Consultores](https://awl.com.do/)

The assistant gives general service information and demonstrates referral to a professional. It has no real client connection and sends no requests. The storyboard is playable locally. The prototype runs no external deployment and exposes no live MCP endpoint. [NitroStack Studio tests](https://docs.nitrostack.ai/docs/studio/test-cases), [NitroStack Studio deployments](https://docs.nitrostack.ai/docs/studio/deployments)

## Start the server

Run `npm ci` and `npm run dev` from the project folder, then open the launcher above. The supplied NitroStack, WeKan and AWL files in `public/brand/` match the official downloads.

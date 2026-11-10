import {app, ipcMain} from 'electron';
import {IPC_MAIN_CHANNELS} from '../../common/constants';
import log from '../logging';
import {AgentEnv, listAgentTools, setToolEntry} from './agent-config';
import {getMcpServerStatus, setMcpServerEnabled} from './index';

const agentEnv = (): AgentEnv => ({
  homeDir: app.getPath('home'),
  platform: process.platform,
  appData: process.env.APPDATA,
});

/** IPC used by the MCP panel: server status/toggle and agent config entries. */
export const initMcpIpcHandlers = () => {
  ipcMain.handle(IPC_MAIN_CHANNELS.MCP_STATUS, async () => getMcpServerStatus());

  ipcMain.handle(IPC_MAIN_CHANNELS.MCP_SET_ENABLED, async (_event, payload: unknown) => {
    const enabled = (payload as {enabled?: unknown} | null)?.enabled;
    if (typeof enabled !== 'boolean') {
      throw new Error('MCP_SET_ENABLED expects {enabled: boolean}');
    }
    return setMcpServerEnabled(enabled);
  });

  ipcMain.handle(IPC_MAIN_CHANNELS.MCP_LIST_TOOLS, async () => listAgentTools(agentEnv()));

  ipcMain.handle(IPC_MAIN_CHANNELS.MCP_SET_TOOL, async (_event, payload: unknown) => {
    const {toolId, add} = (payload ?? {}) as {toolId?: unknown; add?: unknown};
    if (typeof toolId !== 'string' || typeof add !== 'boolean') {
      throw new Error('MCP_SET_TOOL expects {toolId: string, add: boolean}');
    }
    const result = setToolEntry(agentEnv(), toolId, add);
    if ('error' in result) {
      log.warn('[mcp] agent config update failed', result.error);
    }
    return {tools: listAgentTools(agentEnv()), result};
  });
};

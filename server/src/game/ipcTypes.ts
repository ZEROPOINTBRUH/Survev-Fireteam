import type { MapDefKey } from "../../../shared/defs/mapDefs.ts";
import type { TeamMode } from "../../../shared/gameConfig.ts";
import type { FindGamePrivateBody, ServerGameConfig } from "../utils/types.ts";
import type { SpectateTokenData } from "./game.ts";

export interface GameData {
    id: string;
    teamMode: TeamMode;
    /** Squad cap for this match (2–8). */
    squadSize: number;
    mapName: MapDefKey;
    canJoin: boolean;
    browsable: boolean;
    aliveCount: number;
    pendingJoinTokens: number;
    startedTime: number;
    stopped: boolean;
    timeRunning: number;
    difficulty?: string;
    endless?: boolean;

    livingPlayers: Array<{
        id: number;
        userId: string | null;
        name: string;
        disconnected: boolean;
    }>;
}

export enum ProcessMsgType {
    Create,
    KeepAlive,
    UpdateData,
    AddJoinToken,
    JoinTokensApplied,
    AddSpectateToken,
}

export interface CreateGameMsg {
    type: ProcessMsgType.Create;
    config: ServerGameConfig;
    id: string;
}

export interface KeepAliveMsg {
    type: ProcessMsgType.KeepAlive;
}

export interface UpdateDataMsg extends GameData {
    type: ProcessMsgType.UpdateData;
}

export interface AddJoinTokenMsg {
    type: ProcessMsgType.AddJoinToken;
    autoFill: boolean;
    tokens: FindGamePrivateBody["playerData"];
    squadName?: string;
}

export interface JoinTokensAppliedMsg {
    type: ProcessMsgType.JoinTokensApplied;
    accepted: number;
    pendingJoinTokens: number;
}

export interface AddSpectateTokenMsg {
    type: ProcessMsgType.AddSpectateToken;
    token: string;
    data: SpectateTokenData;
}

export type ProcessMsg =
    | CreateGameMsg
    | KeepAliveMsg
    | UpdateDataMsg
    | AddJoinTokenMsg
    | JoinTokensAppliedMsg
    | AddSpectateTokenMsg;

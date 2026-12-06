package com.faceclaw.wear.ui

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.rememberScalingLazyListState
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.Icon
import androidx.wear.compose.material.ListHeader
import androidx.wear.compose.material.PositionIndicator
import androidx.wear.compose.material.Scaffold
import androidx.wear.compose.material.Text
import androidx.wear.compose.material.TimeText
import com.faceclaw.wear.Command
import com.faceclaw.wear.Haptics
import com.faceclaw.wear.PhoneLink
import com.faceclaw.wear.R

/** Glasses and phone status, with the connection / display / lock switches. */
@Composable
fun StatusScreen(link: PhoneLink, haptics: Haptics, onOpenSettings: () -> Unit) {
    val state by link.state.collectAsStateWithLifecycle()
    val linkStatus by link.link.collectAsStateWithLifecycle()
    val notice by link.notice.collectAsStateWithLifecycle()
    val listState = rememberScalingLazyListState()
    val connected = state?.connected == true

    Scaffold(
        timeText = { TimeText() },
        positionIndicator = { PositionIndicator(scalingLazyListState = listState) },
    ) {
        ScalingLazyColumn(state = listState, modifier = Modifier.fillMaxSize()) {
            item { ListHeader { Text(stringResource(R.string.status_glasses)) } }
            item {
                // Ordinarily the glasses' own top bar shows battery. While
                // charging that screen is inside the case, so show it here.
                val phaseLabel = when {
                    state == null -> stringResource(R.string.status_no_status)
                    state?.charging == true || state?.phase == "charging" ->
                        stringResource(R.string.status_charging)
                    connected -> stringResource(R.string.status_connected)
                    state?.phase == "connecting" -> stringResource(R.string.status_connecting)
                    state?.phase == "disconnecting" -> stringResource(R.string.status_disconnecting)
                    else -> stringResource(R.string.status_disconnected)
                }
                Chip(
                    onClick = {
                        haptics.click()
                        link.sendCommand(if (connected) Command.DISCONNECT else Command.CONNECT)
                    },
                    label = { Text(phaseLabel, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    secondaryLabel = {
                        Text(
                            stringResource(
                                if (connected) R.string.status_disconnect_action else R.string.status_connect_action,
                            ),
                        )
                    },
                    colors = if (connected) ChipDefaults.primaryChipColors() else ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                    enabled = linkStatus.appRunning != false,
                )
            }
            item {
                val on = state?.screenOn == true
                Chip(
                    onClick = {
                        haptics.click()
                        link.sendCommand(if (on) Command.SLEEP else Command.WAKE)
                    },
                    label = { Text(stringResource(if (on) R.string.status_display_on else R.string.status_display_off)) },
                    secondaryLabel = { Text(stringResource(if (on) R.string.status_turn_off_action else R.string.status_wake_action)) },
                    colors = ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                    enabled = connected && state?.locked != true,
                )
            }
            item {
                val locked = state?.locked == true
                Chip(
                    onClick = {
                        haptics.click()
                        link.sendCommand(if (locked) Command.UNLOCK else Command.LOCK)
                    },
                    label = { Text(stringResource(if (locked) R.string.status_locked else R.string.status_unlocked)) },
                    secondaryLabel = {
                        Text(
                            when {
                                locked && state?.canUnlock == false -> stringResource(R.string.status_unlock_from_phone)
                                locked -> stringResource(R.string.status_unlock_action)
                                else -> stringResource(R.string.status_lock_action)
                            },
                        )
                    },
                    colors = ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                    enabled = connected && !(locked && state?.canUnlock == false),
                )
            }
            state?.foreground?.let { foreground ->
                item {
                    Chip(
                        onClick = { haptics.click(); link.sendCommand(Command.SIDEBAR) },
                        label = {
                            Text(
                                stringResource(R.string.status_on_screen, foreground.title),
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        },
                        secondaryLabel = { Text(stringResource(R.string.status_open_sidebar)) },
                        colors = ChipDefaults.secondaryChipColors(),
                        modifier = Modifier.fillMaxWidth(),
                        enabled = connected,
                    )
                }
            }

            item { ListHeader { Text(stringResource(R.string.status_phone)) } }
            item {
                val phoneLabel = when {
                    !linkStatus.phoneReachable -> stringResource(R.string.status_no_phone_connected)
                    !linkStatus.phoneAppInstalled -> stringResource(R.string.status_app_not_installed)
                    linkStatus.appRunning == false -> stringResource(R.string.status_app_not_running)
                    else -> linkStatus.phoneName.ifBlank { stringResource(R.string.status_phone) }
                }
                val detail = when {
                    !linkStatus.phoneReachable -> stringResource(R.string.status_check_bluetooth)
                    !linkStatus.phoneAppInstalled -> stringResource(R.string.status_install_action)
                    linkStatus.appRunning == false -> stringResource(R.string.status_open_action)
                    state?.version?.isNotBlank() == true ->
                        stringResource(R.string.status_phone_version, state?.version.orEmpty())
                    else -> stringResource(R.string.status_refresh_action)
                }
                Chip(
                    onClick = { haptics.click(); link.refresh() },
                    label = { Text(phoneLabel, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    secondaryLabel = { Text(detail) },
                    icon = { Icon(painterResource(R.drawable.ic_refresh), contentDescription = null, modifier = Modifier.size(20.dp)) },
                    colors = ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            if (state?.remoteEnabled == false) {
                item {
                    Text(
                        stringResource(R.string.status_watch_control_off),
                        style = androidx.wear.compose.material.MaterialTheme.typography.caption2,
                    )
                }
            }
            item {
                Chip(
                    onClick = onOpenSettings,
                    label = { Text(stringResource(R.string.status_watch_settings)) },
                    icon = { Icon(painterResource(R.drawable.ic_settings), contentDescription = null, modifier = Modifier.size(20.dp)) },
                    colors = ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
        NoticeOverlay(notice)
    }
}

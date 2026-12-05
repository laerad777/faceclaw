package com.faceclaw.wear.ui

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.style.TextAlign
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.rememberScalingLazyListState
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.ListHeader
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.PositionIndicator
import androidx.wear.compose.material.Scaffold
import androidx.wear.compose.material.Switch
import androidx.wear.compose.material.Text
import androidx.wear.compose.material.TimeText
import androidx.wear.compose.material.ToggleChip
import com.faceclaw.wear.BuildConfig
import com.faceclaw.wear.Prefs
import com.faceclaw.wear.R
import com.faceclaw.wear.WatchPrefs

/** Watch-local preferences: feel of the pad and crown. */
@Composable
fun SettingsScreen(prefs: Prefs, store: WatchPrefs) {
    val listState = rememberScalingLazyListState()
    Scaffold(
        timeText = { TimeText() },
        positionIndicator = { PositionIndicator(scalingLazyListState = listState) },
    ) {
        ScalingLazyColumn(state = listState, modifier = Modifier.fillMaxSize()) {
            item { ListHeader { Text(stringResource(R.string.settings_touchpad)) } }
            item {
                ToggleChip(
                    checked = prefs.haptics,
                    onCheckedChange = { on -> store.update { it.copy(haptics = on) } },
                    label = { Text(stringResource(R.string.settings_vibrate)) },
                    toggleControl = { Switch(checked = prefs.haptics) },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item {
                ToggleChip(
                    checked = prefs.keepScreenOn,
                    onCheckedChange = { on -> store.update { it.copy(keepScreenOn = on) } },
                    label = { Text(stringResource(R.string.settings_keep_screen_on)) },
                    secondaryLabel = { Text(stringResource(R.string.settings_keep_screen_on_detail)) },
                    toggleControl = { Switch(checked = prefs.keepScreenOn) },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item { ListHeader { Text(stringResource(R.string.settings_tip_taps)) } }
            item {
                ToggleChip(
                    checked = prefs.fingerTaps,
                    onCheckedChange = { on -> store.update { it.copy(fingerTaps = on) } },
                    label = { Text(stringResource(R.string.settings_finger_taps)) },
                    secondaryLabel = { Text(stringResource(R.string.settings_finger_taps_detail)) },
                    toggleControl = { Switch(checked = prefs.fingerTaps) },
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item {
                Chip(
                    onClick = { store.update { it.copy(tapSensitivity = it.tapSensitivity.next()) } },
                    label = { Text(stringResource(R.string.settings_tap_sensitivity)) },
                    secondaryLabel = { Text(stringResource(prefs.tapSensitivity.labelRes)) },
                    colors = ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                    enabled = prefs.fingerTaps,
                )
            }
            item {
                Text(
                    stringResource(R.string.settings_finger_taps_note),
                    style = MaterialTheme.typography.caption3,
                    color = MaterialTheme.colors.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )
            }
            item { ListHeader { Text(stringResource(R.string.settings_crown)) } }
            item {
                Chip(
                    onClick = { store.update { it.copy(crownSensitivity = it.crownSensitivity.next()) } },
                    label = { Text(stringResource(R.string.settings_sensitivity)) },
                    secondaryLabel = { Text(stringResource(prefs.crownSensitivity.labelRes)) },
                    colors = ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
            item { ListHeader { Text(stringResource(R.string.settings_buttons)) } }
            item {
                Text(
                    stringResource(R.string.settings_buttons_note),
                    style = MaterialTheme.typography.caption2,
                    color = MaterialTheme.colors.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )
            }
            item {
                Text(
                    stringResource(R.string.settings_version, BuildConfig.VERSION_NAME),
                    style = MaterialTheme.typography.caption3,
                    color = MaterialTheme.colors.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )
            }
        }
    }
}

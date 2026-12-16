function [fig, ax] = gf_axes()
% Shared look for the MATLAB templates
fig = figure('Visible', 'off', 'Color', '#111111', 'Units', 'pixels', 'Position', [0 0 760 520]);
ax = axes(fig, 'Color', '#111111', 'XColor', '#ece6e2', 'YColor', '#ece6e2', 'ZColor', '#ece6e2', 'GridColor', '#5a6a72', 'FontName', 'Times', 'FontSize', 14, 'TickLabelInterpreter', 'latex');
hold(ax, 'on'); grid(ax, 'on'); box(ax, 'on');
end

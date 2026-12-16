function gf_second_order_step(input, output)
% Step response of a second-order system
v = jsondecode(fileread(input));
[fig, ax] = gf_axes();
colors = {'#58c4dd', '#ffff00', '#83c167', '#fc6255'}; wn = v.naturalFrequency; t = linspace(0, 20 / wn, 800);
for i = 1:numel(v.damping)
    z = v.damping(i);
    if abs(z - 1) < 1e-6, y = 1 - exp(-wn * t) .* (1 + wn * t);
    elseif z < 1, wd = wn * sqrt(1 - z^2); y = 1 - exp(-z * wn * t) .* (cos(wd * t) + z * wn / wd * sin(wd * t));
    else, r = wn * sqrt(z^2 - 1); p = -z * wn + r; q = -z * wn - r; y = 1 + (q * exp(p * t) - p * exp(q * t)) / (p - q);
    end
    plot(ax, t, y, 'LineWidth', 2.4, 'Color', colors{i}, 'DisplayName', sprintf('$\\zeta = %.3g$', z));
end
yline(ax, 1, '--', 'Color', '#9a9a9a', 'HandleVisibility', 'off'); xlabel(ax, 'time (s)', 'Interpreter', 'latex'); ylabel(ax, 'response', 'Interpreter', 'latex');
if v.showLegend, legend(ax, 'Interpreter', 'latex', 'TextColor', '#ece6e2', 'Color', '#111111', 'EdgeColor', 'none', 'Location', 'southeast'); end
exportgraphics(fig, output, 'Resolution', 160, 'BackgroundColor', 'current');
end

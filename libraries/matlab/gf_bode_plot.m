function gf_bode_plot(input, output)
% Bode magnitude and phase
v = jsondecode(fileread(input));
[fig, ax] = gf_axes();
if v.toDecade <= v.fromDecade || all(v.denominator == 0), error('Use toDecade above fromDecade and a nonzero denominator.'); end
delete(ax); w = logspace(v.fromDecade, v.toDecade, 900); h = polyval(v.numerator(:).', 1i * w) ./ polyval(v.denominator(:).', 1i * w);
data = {20 * log10(abs(h)), unwrap(angle(h)) * 180 / pi}; names = {'magnitude (dB)', 'phase (deg)'}; colors = {'#58c4dd', '#ffff00'};
for i = 1:2
    a = subplot(2, 1, i, 'Parent', fig); semilogx(a, w, data{i}, 'LineWidth', 2.4, 'Color', colors{i}); grid(a, 'on');
    set(a, 'Color', '#111111', 'XColor', '#ece6e2', 'YColor', '#ece6e2', 'GridColor', '#5a6a72', 'FontName', 'Times', 'FontSize', 13); ylabel(a, names{i});
end
xlabel(a, 'frequency (rad/s)');
exportgraphics(fig, output, 'Resolution', 160, 'BackgroundColor', 'current');
end

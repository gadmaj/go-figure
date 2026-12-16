function gf_surface_plot(input, output)
% Shaded surface
v = jsondecode(fileread(input));
[fig, ax] = gf_axes();
[x, y] = meshgrid(linspace(-3, 3, 90)); r = hypot(x, y) * 3 + 1e-6;
switch v.surface
    case 'peaks', z = peaks(x, y);
    case 'saddle', z = x.^2 - y.^2;
    case 'ripple', z = sin(r) ./ r;
    otherwise, z = x.^2 + y.^2;
end
surf(ax, x, y, z, 'EdgeColor', 'none', 'FaceColor', 'interp', 'FaceLighting', 'gouraud'); colormap(ax, parula); camlight(ax, 'headlight'); view(ax, v.azimuth, v.elevation); axis(ax, 'tight');
xlabel(ax, '$x$', 'Interpreter', 'latex'); ylabel(ax, '$y$', 'Interpreter', 'latex'); zlabel(ax, '$z$', 'Interpreter', 'latex');
exportgraphics(fig, output, 'Resolution', 160, 'BackgroundColor', 'current');
end
